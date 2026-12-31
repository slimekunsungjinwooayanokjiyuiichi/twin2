import { NextResponse } from "next/server";
import { getAdmin, loadBoxBySlug, purgeBox, isBurnExpired } from "@/lib/supabaseAdmin";
import { verifySecret, normalizeName, hashIp, getClientIp, signUnlockSession } from "@/lib/crypto";
import type { BoxPayload, UnlockResult } from "@/lib/schemas";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const admin = getAdmin();

  let body: { key?: string } = {};
  try {
    body = await req.json();
  } catch {
    body = {};
  }
  const key = typeof body.key === "string" ? body.key.slice(0, 128) : "";

  const ipHash = hashIp(getClientIp(req));
  const windowStart = new Date(Date.now() - 15 * 60 * 1000).toISOString();
  const { count } = await admin
    .from("box_unlock_attempts")
    .select("id", { count: "exact", head: true })
    .eq("slug", slug)
    .eq("ip_hash", ipHash)
    .eq("success", false)
    .gte("attempted_at", windowStart);
  if ((count ?? 0) >= 8) {
    return NextResponse.json(
      { error: "take a breath and try the key again in a few minutes" },
      { status: 429 }
    );
  }

  let box;
  try {
    box = await loadBoxBySlug(slug);
  } catch {
    return NextResponse.json({ error: "the shelf is unreachable right now" }, { status: 500 });
  }
  if (!box) return NextResponse.json({ error: "no such parcel" }, { status: 404 });

  if (isBurnExpired(box)) {
    await purgeBox(box);
    box.status = "burned";
  }
  if (box.status === "burned") {
    return NextResponse.json({ error: "this parcel has already been unwrapped and tucked away." }, { status: 410 });
  }

  const logAttempt = async (success: boolean) => {
    await admin.from("box_unlock_attempts").insert({ slug, ip_hash: ipHash, success });
  };

  const keyOk =
    box.lock_mode === "none" ||
    verifySecret(box.lock_mode === "name_match" ? normalizeName(key) : key.trim(), box.passkey_hash);

  if (box.lifecycle_mode === "midnight" && box.unlock_at && Date.now() < new Date(box.unlock_at).getTime()) {
    if (!(box.allow_early_with_key && keyOk)) {
      return NextResponse.json({ unlockAt: box.unlock_at }, { status: 423 });
    }
  }

  if (!keyOk) {
    await logAttempt(false);
    return NextResponse.json({ error: "that key doesn't fit this lock" }, { status: 403 });
  }
  await logAttempt(true);

  const nowIso = new Date().toISOString();
  const updates: Record<string, unknown> = {
    open_count: box.open_count + 1,
    first_opened_at: box.first_opened_at ?? nowIso,
  };
  let burnExpiresAt: string | null = box.burn_expires_at;
  let status = box.status as "sealed" | "burning";
  if (box.lifecycle_mode === "ephemeral" && box.status === "sealed") {
    status = "burning";
    burnExpiresAt = new Date(Date.now() + 30 * 60 * 1000).toISOString();
    updates.status = "burning";
    updates.burn_expires_at = burnExpiresAt;
  }
  await admin.from("gift_boxes").update(updates).eq("id", box.id);

  const payload = box.payload as BoxPayload;
  const paths: string[] = [];
  for (const m of payload.media ?? []) if (m.storagePath) paths.push(m.storagePath);
  for (const s of payload.stickers ?? []) if (s.storagePath) paths.push(s.storagePath);

  if (paths.length > 0) {
    const { data, error } = await admin.storage.from("box-media").createSignedUrls(paths, 3600);
    if (!error && data) {
      const byPath = new Map(data.map((d) => [d.path, d.signedUrl]));
      for (const m of payload.media ?? []) {
        if (m.storagePath) m.signedUrl = byPath.get(m.storagePath) ?? undefined;
      }
      for (const s of payload.stickers ?? []) {
        if (s.storagePath) s.signedUrl = byPath.get(s.storagePath) ?? undefined;
      }
    }
  }

  const result: UnlockResult = {
    payload,
    toName: box.to_name,
    fromName: box.from_name,
    occasion: box.occasion as UnlockResult["occasion"],
    lifecycleMode: box.lifecycle_mode as UnlockResult["lifecycleMode"],
    status,
    burnExpiresAt,
    unlockSessionToken: signUnlockSession(slug),
  };
  return NextResponse.json(result);
}
