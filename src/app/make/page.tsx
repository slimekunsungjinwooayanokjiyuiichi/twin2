"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { emptyDraft, draftItemCount, type BoxDraft, type OccasionMode, type SealConfig } from "@/lib/schemas";
import { loadDraft, saveDraft } from "@/lib/draftStore";
import LetterStudio from "@/components/studios/LetterStudio";
import StickerStudio from "@/components/studios/StickerStudio";
import StitchStudio from "@/components/studios/StitchStudio";
import TuneStudio from "@/components/studios/TuneStudio";
import KeychainStudio from "@/components/studios/KeychainStudio";
import MediaStudio from "@/components/studios/MediaStudio";
import { renderStitchCanvas } from "@/lib/emojiStitch";
import { getBlobUrl } from "@/lib/blobUrl";
import { stickerImageSrc } from "@/lib/stickerRender";

type StudioId = "letter" | "stickers" | "stitch" | "tune" | "keychain" | "media";

const OCCASIONS: { id: OccasionMode; label: string; seal: SealConfig }[] = [
  { id: "nye", label: "Warm Eve", seal: { paper: "cream", tape: "petal", wax: "LOVE ♥" } },
  { id: "mom", label: "For Mom", seal: { paper: "blush", tape: "rosewood", wax: "MOM" } },
  { id: "bestie", label: "For Bestie", seal: { paper: "sage", tape: "champagne", wax: "BESTIE" } },
  { id: "classic", label: "Classic", seal: { paper: "kraft", tape: "kraft", wax: "LOVE ♥" } },
];

const CARDS: { id: StudioId; title: string; hint: string; tilt: number; drift: number }[] = [
  { id: "letter", title: "Letter", hint: "a note in an opening envelope", tilt: -1.4, drift: 5 },
  { id: "stickers", title: "Stickers", hint: "draw, search or cut your own", tilt: 0, drift: 5.8 },
  { id: "stitch", title: "Stitch", hint: "flowers & emoji in thread", tilt: 1.4, drift: 6.6 },
  { id: "tune", title: "Soundtrack", hint: "a song or a punched tune", tilt: -0.7, drift: 5.4 },
  { id: "keychain", title: "Keychain", hint: "resin charm, pressed foil", tilt: 0.7, drift: 6.2 },
  { id: "media", title: "Keepsakes", hint: "photos, vectors, voice notes", tilt: -1.1, drift: 7 },
];

function StitchMini({ cells }: { cells: [number, number, string][] }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (ref.current) renderStitchCanvas(ref.current, cells, { cellPx: 5 });
  }, [cells]);
  return <canvas ref={ref} className="w-20 h-20 rounded" />;
}

export default function MakePage() {
  const router = useRouter();
  const [draft, setDraft] = useState<BoxDraft>(emptyDraft());
  const [blobs, setBlobs] = useState<Record<string, Blob>>({});
  const [loaded, setLoaded] = useState(false);
  const [studio, setStudio] = useState<StudioId | null>(null);
  const saveTimer = useRef(0);

  useEffect(() => {
    let alive = true;
    void loadDraft().then((d) => {
      if (!alive) return;
      if (d) {
        setDraft(d.draft);
        setBlobs(d.mediaBlobs);
      }
      setLoaded(true);
    });
    return () => { alive = false; };
  }, []);

  useEffect(() => {
    if (!loaded) return;
    window.clearTimeout(saveTimer.current);
    saveTimer.current = window.setTimeout(() => {
      void saveDraft(draft, blobs);
    }, 400);
    return () => window.clearTimeout(saveTimer.current);
  }, [draft, blobs, loaded]);

  const setBlob = (id: string, blob: Blob | null) =>
    setBlobs((prev) => {
      const next = { ...prev };
      if (blob) next[id] = blob;
      else delete next[id];
      return next;
    });

  const count = draftItemCount(draft);
  const done: Record<StudioId, boolean> = {
    letter: draft.letter !== null,
    stickers: draft.stickers.length > 0,
    stitch: draft.stitch !== null,
    tune: draft.tune !== null,
    keychain: draft.keychain !== null,
    media: draft.media.length > 0,
  };

  return (
    <main className="min-h-dvh px-6 py-14 max-w-5xl mx-auto pk-in">
      <header className="flex items-baseline justify-between flex-wrap gap-4 mb-2">
        <Link href="/" className="mark mark-inner">
          <span className="mark-little">a little</span>
          <span className="mark-love">love</span>
          <span className="mark-for">for you</span>
        </Link>
        <button
          type="button"
          disabled={count < 1}
          onClick={() => router.push("/seal")}
          className="quiet-pill !text-ink !border-ink/40 disabled:opacity-35 disabled:pointer-events-none !text-sm !px-5 !py-2.5"
        >
          seal it →
        </button>
      </header>

      <div className="flex items-baseline gap-5 flex-wrap mt-8 mb-3">
        <label className="text-2xl" style={{ letterSpacing: "-0.03em" }}>
          to{" "}
          <input
            value={draft.toName}
            onChange={(e) => setDraft({ ...draft, toName: e.target.value.slice(0, 40) })}
            placeholder="bestie"
            className="bg-transparent border-b border-ink/30 focus:border-ink/70 outline-none w-[150px] font-hand text-2xl"
          />
        </label>
        <label className="text-2xl" style={{ letterSpacing: "-0.03em" }}>
          from{" "}
          <input
            value={draft.fromName}
            onChange={(e) => setDraft({ ...draft, fromName: e.target.value.slice(0, 40) })}
            placeholder="me"
            className="bg-transparent border-b border-ink/30 focus:border-ink/70 outline-none w-[150px] font-hand text-2xl"
          />
        </label>
      </div>

      <div className="flex gap-2 flex-wrap mb-4">
        {OCCASIONS.map((o) => (
          <button
            key={o.id}
            type="button"
            className={`quiet-pill ${draft.occasion === o.id ? "!text-ink !border-ink/40" : ""}`}
            onClick={() => setDraft({ ...draft, occasion: o.id, seal: o.seal })}
          >
            {o.label}
          </button>
        ))}
      </div>

      <p className="text-muted text-sm mb-10">
        Add what feels right. One thing is plenty. Skip whatever you don&apos;t need.
      </p>

      <div className="grid grid-cols-2 md:grid-cols-3 gap-6 justify-items-center">
        {CARDS.map((card, i) => (
          <button
            key={card.id}
            type="button"
            onClick={() => setStudio(card.id)}
            className="relative bg-paper rounded-xl p-5 text-left w-[224px] h-[272px] transition-transform duration-200 hover:-translate-y-2"
            style={{ transform: `rotate(${card.tilt}deg)`, boxShadow: "var(--shadow-card)" }}
          >
            {done[card.id] && (
              <span className="absolute top-3 right-3 w-[5px] h-[5px] rounded-full" style={{ background: "#c98fa2" }} />
            )}
            <h3 className="font-script text-3xl mb-1">{card.title}</h3>
            <p className="slip text-faint">{card.hint}</p>
            <div
              className="absolute bottom-5 left-5 right-5 h-28 grid place-items-center pk-drift"
              style={{ ["--drift-dur" as string]: `${card.drift}s`, ["--drift-delay" as string]: `${i * 0.7}s` }}
            >
              {card.id === "letter" && draft.letter && (
                <div className="bg-white/80 rounded px-3 py-2 w-full rotate-[-2deg]" style={{ boxShadow: "var(--shadow-card)" }}>
                  <p className="font-hand text-lg truncate" style={{ color: draft.letter.ink }}>
                    {draft.letter.text || "a letter…"}
                  </p>
                </div>
              )}
              {card.id === "stickers" && draft.stickers.length > 0 && (
                <div className="flex gap-1">
                  {draft.stickers.slice(0, 3).map((s) => (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img key={s.id} alt=""
                      src={stickerImageSrc(s, blobs[s.id])}
                      className="w-12 h-12 object-contain" />
                  ))}
                </div>
              )}
              {card.id === "stitch" && draft.stitch && <StitchMini cells={draft.stitch.cells} />}
              {card.id === "tune" && draft.tune && (
                <div className="w-28 h-16 rounded-lg grid place-items-center font-hand text-lg"
                  style={{ background: "rgba(232,180,184,0.5)", boxShadow: "var(--shadow-card)" }}>
                  {draft.tune.mode === "song" ? "♪ a song" : "♪ a tune"}
                </div>
              )}
              {card.id === "keychain" && draft.keychain && (
                <div className="grid place-items-center font-slip text-xs"
                  style={{
                    clipPath: "ellipse(35% 45% at 50% 50%)",
                    background: `radial-gradient(circle at 34% 28%, rgba(255,255,255,0.7), ${draft.keychain.charmTint} 70%)`,
                    width: 80, height: 96,
                  }}>
                  {draft.keychain.engraving.text ?? "✦"}
                </div>
              )}
              {card.id === "media" && draft.media.length > 0 && (
                <div className="bg-white p-1.5 pb-4 rotate-[2deg]" style={{ boxShadow: "var(--shadow-card)" }}>
                  {draft.media[0].kind === "photo" && blobs[draft.media[0].id] ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={getBlobUrl(blobs[draft.media[0].id])} alt="" className="w-16 h-16 object-cover" />
                  ) : (
                    <div className="w-16 h-16 grid place-items-center font-script text-xl bg-sheet">
                      {draft.media[0].kind === "audio" ? "♪" : "❀"}
                    </div>
                  )}
                </div>
              )}
              {!done[card.id] && <span className="font-script text-4xl opacity-15">+</span>}
            </div>
          </button>
        ))}
      </div>

      {studio === "letter" && (
        <LetterStudio initial={draft.letter} onClose={() => setStudio(null)}
          onSave={(letter) => setDraft((d) => ({ ...d, letter }))} />
      )}
      {studio === "stickers" && (
        <StickerStudio initial={draft.stickers} blobs={blobs} setBlob={setBlob} onClose={() => setStudio(null)}
          onSave={(stickers) => setDraft((d) => ({ ...d, stickers }))} />
      )}
      {studio === "stitch" && (
        <StitchStudio initial={draft.stitch} onClose={() => setStudio(null)}
          onSave={(stitch) => setDraft((d) => ({ ...d, stitch }))} />
      )}
      {studio === "tune" && (
        <TuneStudio initial={draft.tune} onClose={() => setStudio(null)}
          onSave={(tune) => setDraft((d) => ({ ...d, tune }))} />
      )}
      {studio === "keychain" && (
        <KeychainStudio initial={draft.keychain} onClose={() => setStudio(null)}
          onSave={(keychain) => setDraft((d) => ({ ...d, keychain }))} />
      )}
      {studio === "media" && (
        <MediaStudio initial={draft.media} blobs={blobs} setBlob={setBlob} onClose={() => setStudio(null)}
          onSave={(media) => setDraft((d) => ({ ...d, media }))} />
      )}
    </main>
  );
}
