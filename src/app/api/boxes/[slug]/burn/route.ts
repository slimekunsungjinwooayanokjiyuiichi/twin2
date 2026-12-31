import { NextResponse } from "next/server";
import { loadBoxBySlug, purgeBox } from "@/lib/supabaseAdmin";
import { verifySecret, verifyUnlockSession } from "@/lib/crypto";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  let body: { unlockSessionToken?: string; creatorToken?: string } = {};
  try {
    body = await req.json();
  } catch {
    body = {};
  }

  let box;
  try {
    box = await loadBoxBySlug(slug);
  } catch {
    return NextResponse.json({ error: "the shelf is unreachable right now" }, { status: 500 });
  }
  if (!box) return NextResponse.json({ error: "no such parcel" }, { status: 404 });
  if (box.status === "burned") return NextResponse.json({ ok: true });

  const byRecipient = verifyUnlockSession(slug, body.unlockSessionToken);
  const bySender =
    typeof body.creatorToken === "string" && verifySecret(body.creatorToken, box.creator_token_hash);

  if (!byRecipient && !bySender) {
    return NextResponse.json({ error: "not allowed to tuck this parcel away" }, { status: 403 });
  }

  await purgeBox(box);
  return NextResponse.json({ ok: true });
}
