import { NextResponse } from "next/server";
import { createBoxSchema, draftItemCount, MAX_BOX_MEDIA_BYTES, type BoxPayload } from "@/lib/schemas";
import { getAdmin } from "@/lib/supabaseAdmin";
import {
  hashSecret,
  normalizeName,
  randomSlug,
  randomReceiptNo,
  randomCreatorToken,
  newBoxId,
} from "@/lib/crypto";
import { sanitizeSvg } from "@/lib/sanitizeSvg";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const PHOTO_MIMES = new Set(["image/webp", "image/jpeg", "image/png"]);
const AUDIO_MIMES = new Set(["audio/webm", "audio/mpeg", "audio/mp4", "audio/wav", "audio/x-m4a", "audio/ogg"]);
const STICKER_MIMES = new Set(["image/png", "image/webp", "image/jpeg"]);

function extFor(mime: string): string {
  const map: Record<string, string> = {
    "image/webp": "webp",
    "image/jpeg": "jpg",
    "image/png": "png",
    "audio/webm": "webm",
    "audio/mpeg": "mp3",
    "audio/mp4": "m4a",
    "audio/wav": "wav",
    "audio/x-m4a": "m4a",
    "audio/ogg": "ogg",
  };
  return map[mime] ?? "bin";
}

export async function POST(req: Request) {
  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return NextResponse.json({ error: "expected multipart form data" }, { status: 400 });
  }

  const metaRaw = form.get("meta");
  if (typeof metaRaw !== "string") {
    return NextResponse.json({ error: "missing box metadata" }, { status: 400 });
  }

  let parsed;
  try {
    parsed = createBoxSchema.parse(JSON.parse(metaRaw));
  } catch (e) {
    const msg = e instanceof Error ? e.message : "invalid box";
    return NextResponse.json({ error: msg.slice(0, 300) }, { status: 400 });
  }

  const payload: BoxPayload = parsed.payload;
  const uploads: { key: string; file: File; path: string; kind: string; contentType: string }[] = [];
  let totalBytes = 0;
  const boxId = newBoxId();

  for (const item of payload.media) {
    if (item.kind === "vector") {
      const clean = sanitizeSvg(item.svgMarkup ?? "");
      if (!clean) return NextResponse.json({ error: "that vector file could not be safely kept" }, { status: 400 });
      item.svgMarkup = clean;
      continue;
    }
    const file = form.get(`media:${item.id}`);
    if (!(file instanceof File)) {
      return NextResponse.json({ error: "a media file is missing from the parcel" }, { status: 400 });
    }
    const rawMime = (file.type || "").split(";")[0].trim().toLowerCase();
    const allowed = item.kind === "photo" ? PHOTO_MIMES : AUDIO_MIMES;
    if (!allowed.has(rawMime)) {
      return NextResponse.json({ error: "unsupported media type" }, { status: 400 });
    }
    if (item.kind === "audio" && file.size > 1.5 * 1024 * 1024) {
      return NextResponse.json({ error: "voice memos stay under 1.5 MB" }, { status: 400 });
    }
    totalBytes += file.size;
    const path = `${boxId}/${item.id}.${extFor(rawMime)}`;
    item.storagePath = path;
    uploads.push({ key: `media:${item.id}`, file, path, kind: item.kind, contentType: rawMime });
  }

  for (const sticker of payload.stickers) {
    if (sticker.svgMarkup) {
      const clean = sanitizeSvg(sticker.svgMarkup);
      if (!clean) return NextResponse.json({ error: "a sticker could not be safely kept" }, { status: 400 });
      sticker.svgMarkup = clean;
    }
    if (sticker.source === "upload" && !sticker.svgMarkup) {
      const file = form.get(`sticker:${sticker.id}`);
      if (!(file instanceof File)) {
        return NextResponse.json({ error: "an uploaded sticker is missing" }, { status: 400 });
      }
      const rawMime = (file.type || "").split(";")[0].trim().toLowerCase();
      if (!STICKER_MIMES.has(rawMime)) {
        return NextResponse.json({ error: "stickers must be png, webp or jpg" }, { status: 400 });
      }
      totalBytes += file.size;
      const path = `${boxId}/sticker-${sticker.id}.${extFor(rawMime)}`;
      sticker.storagePath = path;
      uploads.push({ key: `sticker:${sticker.id}`, file, path, kind: "sticker_upload", contentType: rawMime });
    }
  }

  if (totalBytes > MAX_BOX_MEDIA_BYTES) {
    return NextResponse.json({ error: "this parcel is over the 3.8 MB parcel limit" }, { status: 400 });
  }

  const slug = randomSlug();
  const receiptNo = randomReceiptNo();
  const creatorToken = randomCreatorToken();

  let passkeyHash: string | null = null;
  if (parsed.lockMode === "passkey") passkeyHash = hashSecret(parsed.passkey!.trim());
  if (parsed.lockMode === "name_match") passkeyHash = hashSecret(normalizeName(parsed.toName));

  const admin = getAdmin();
  const itemCount = draftItemCount(payload);

  const { error: insertError } = await admin.from("gift_boxes").insert({
    id: boxId,
    slug,
    receipt_no: receiptNo,
    occasion: parsed.occasion,
    to_name: parsed.toName,
    from_name: parsed.fromName,
    paper_style: parsed.paperStyle,
    tape_style: parsed.tapeStyle,
    wax_seal: parsed.waxSeal,
    lock_mode: parsed.lockMode,
    passkey_hash: passkeyHash,
    passkey_hint: parsed.passkeyHint,
    creator_token_hash: hashSecret(creatorToken),
    lifecycle_mode: parsed.lifecycleMode,
    unlock_at: parsed.lifecycleMode === "midnight" ? parsed.unlockAt : null,
    allow_early_with_key: parsed.allowEarlyWithKey,
    payload,
    item_count: itemCount,
    expires_at: new Date(Date.now() + 365 * 24 * 3600 * 1000).toISOString(),
  });

  if (insertError) {
    return NextResponse.json({ error: "the box could not be sealed right now" }, { status: 500 });
  }

  const uploadedPaths: string[] = [];
  try {
    for (const up of uploads) {
      const bytes = Buffer.from(await up.file.arrayBuffer());
      const { error } = await admin.storage
        .from("box-media")
        .upload(up.path, bytes, { contentType: up.contentType, upsert: false });
      if (error) throw error;
      uploadedPaths.push(up.path);
    }
    if (uploads.length > 0) {
      const { error } = await admin.from("box_media_assets").insert(
        uploads.map((u) => ({
          box_id: boxId,
          storage_path: u.path,
          mime_type: u.contentType,
          size_bytes: u.file.size,
          kind: u.kind,
        }))
      );
      if (error) throw error;
    }
  } catch {
    if (uploadedPaths.length > 0) {
      await admin.storage.from("box-media").remove(uploadedPaths);
    }
    await admin.from("gift_boxes").delete().eq("id", boxId);
    return NextResponse.json({ error: "media upload failed — nothing was sent, try again" }, { status: 500 });
  }

  return NextResponse.json({
    slug,
    receiptNo,
    creatorToken,
    sharePath: `/b/${slug}`,
  });
}
