import { NextResponse } from "next/server";
import { loadBoxBySlug, purgeBox, isBurnExpired } from "@/lib/supabaseAdmin";
import type { BoxMeta } from "@/lib/schemas";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(_req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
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
    return NextResponse.json({ status: "burned" } satisfies Partial<BoxMeta>);
  }

  const meta: BoxMeta = {
    status: box.status as BoxMeta["status"],
    toName: box.to_name,
    fromName: box.from_name,
    occasion: box.occasion as BoxMeta["occasion"],
    paperStyle: box.paper_style,
    tapeStyle: box.tape_style,
    waxSeal: box.wax_seal,
    lockMode: box.lock_mode as BoxMeta["lockMode"],
    passkeyHint: box.passkey_hint,
    lifecycleMode: box.lifecycle_mode as BoxMeta["lifecycleMode"],
    unlockAt: box.unlock_at,
    allowEarlyWithKey: box.allow_early_with_key,
    itemCount: box.item_count,
  };
  return NextResponse.json(meta);
}
