"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";

interface SentRecord {
  receiptNo: string;
  creatorToken: string;
  toName: string;
  fromName: string;
  itemCount: number;
  lockMode: string;
  passkey: string;
  hint: string;
  lifecycleMode: string;
  contents: { letter: boolean; stickers: number; stitch: boolean; tune: boolean; keychain: boolean; media: number };
}

export default function SentPage() {
  const { slug } = useParams<{ slug: string }>();
  const [rec, setRec] = useState<SentRecord | null>(null);
  const [includeKey, setIncludeKey] = useState(false);
  const [copied, setCopied] = useState("");

  useEffect(() => {
    const raw = window.localStorage.getItem(`allfy-sent-${slug}`);
    if (raw) {
      try { setRec(JSON.parse(raw)); } catch { setRec(null); }
    }
  }, [slug]);

  const shareUrl =
    typeof window !== "undefined" ? `${window.location.origin}/b/${slug}` : `/b/${slug}`;

  const inviteText = () => {
    const name = rec?.toName || "you";
    let msg = `i packed a little box for you, ${name} ❀\nopen it here: ${shareUrl}\nbox code: ${slug}`;
    if (rec?.lockMode === "passkey") {
      if (includeKey && rec.passkey) msg += `\nthe secret key: ${rec.passkey}`;
      else if (rec.hint) msg += `\nhint for the key: ${rec.hint}`;
      else msg += `\ni'll whisper you the key separately.`;
    } else if (rec?.lockMode === "name_match") {
      msg += `\njust type your name to open it.`;
    }
    if (rec?.lifecycleMode === "midnight") msg += `\nit stays sealed until midnight — open it when the year turns ✨`;
    if (rec?.lifecycleMode === "ephemeral") msg += `\nit's a little ephemeral — read it while it's warm.`;
    return msg;
  };

  const copy = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(label);
      window.setTimeout(() => setCopied(""), 2200);
    } catch { /* clipboard unavailable */ }
  };

  const contents: string[] = [];
  if (rec?.contents.letter) contents.push("a letter");
  if (rec?.contents.stickers) contents.push(`${rec.contents.stickers} die-cut sticker${rec.contents.stickers > 1 ? "s" : ""}`);
  if (rec?.contents.stitch) contents.push("a stitched cloth");
  if (rec?.contents.tune) contents.push("a cassette");
  if (rec?.contents.keychain) contents.push("a resin keychain");
  if (rec?.contents.media) contents.push(`${rec.contents.media} keepsake${rec.contents.media > 1 ? "s" : ""}`);

  return (
    <main className="min-h-dvh grid place-items-center px-6 py-16">
      <div className="w-full max-w-sm">
        <div className="printing torn-bottom bg-[#fffdf6] px-7 pt-8 pb-10 font-slip text-[12px] leading-6 text-[#26201c]/85"
          style={{ boxShadow: "var(--shadow-lift)" }}>
          <p className="text-center tracking-[0.16em]">A LITTLE LOVE FOR YOU</p>
          <p className="text-center text-[10px] text-faint tracking-[0.16em]">PARCEL RECEIPT · NYE 2026 → 2027</p>
          <p className="my-3 border-t border-dashed border-[#26201c]/25" />
          <p>PARCEL NO. {rec?.receiptNo ?? "······"}</p>
          <p>SLUG&nbsp;&nbsp;&nbsp;&nbsp; {slug}</p>
          <p>TO&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; {(rec?.toName ?? "…").toUpperCase()}</p>
          <p>FROM&nbsp;&nbsp;&nbsp;&nbsp; {(rec?.fromName || "ME").toUpperCase()}</p>
          <p className="my-3 border-t border-dashed border-[#26201c]/25" />
          <p>CONTENTS ({rec?.itemCount ?? "·"}):</p>
          {contents.length > 0 ? contents.map((c) => <p key={c}>· {c.toUpperCase()}</p>) : <p>· A WARM LITTLE SOMETHING</p>}
          <p className="my-3 border-t border-dashed border-[#26201c]/25" />
          <p>LOCK: {(rec?.lockMode === "passkey" ? "SECRET PASSKEY" : rec?.lockMode === "name_match" ? "RECIPIENT NAME" : "LINK ONLY")}</p>
          {rec?.lockMode === "passkey" && <p className="text-[10px] text-faint">KEEP THE KEY SAFE — SEND IT SEPARATELY{rec.hint ? ` · HINT: ${rec.hint.toUpperCase()}` : ""}</p>}
          <p>LIFE: {(rec?.lifecycleMode ?? "keepsake").toUpperCase()}</p>
          <p className="my-3 border-t border-dashed border-[#26201c]/25" />
          <p className="text-center">❀ SEALED WITH CARE ❀</p>
        </div>

        <div className="flex flex-col gap-3 mt-8 items-center pk-in">
          {rec?.lockMode === "passkey" && (
            <label className="slip text-muted flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={includeKey} onChange={(e) => setIncludeKey(e.target.checked)} />
              include key in copied text
            </label>
          )}
          <button type="button" className="quiet-pill !text-ink !border-ink/40 !text-xs !px-6 !py-3"
            onClick={() => void copy(inviteText(), "invite")}>
            {copied === "invite" ? "copied ✓" : "copy message with link + hint"}
          </button>
          <button type="button" className="quiet-pill" onClick={() => void copy(shareUrl, "link")}>
            {copied === "link" ? "copied ✓" : "copy link only"}
          </button>
          <Link href={`/b/${slug}`} className="quiet-pill">preview sealed box</Link>
          <Link href="/make" className="quiet-pill">make another box</Link>
        </div>
      </div>
    </main>
  );
}
