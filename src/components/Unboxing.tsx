"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Parcel3D, { type PaperStyle, type TapeStyle, type WaxSeal } from "@/components/Parcel3D";
import Envelope from "@/components/Envelope";
import Cassette from "@/components/Cassette";
import KeychainCharm from "@/components/KeychainCharm";
import { renderStitchCanvas } from "@/lib/emojiStitch";
import { playMusicBox, type SequenceHandle } from "@/lib/audioSynth";
import { buildKeepsakeZip, downloadBlob } from "@/components/KeepCopyZip";
import { stickerImageSrc } from "@/lib/stickerRender";
import type { BoxMeta, UnlockResult, MediaKeepsakeItem } from "@/lib/schemas";

type Phase = "loading" | "sealed" | "countdown" | "unlocked" | "opened" | "burned" | "missing";
type OpenItem =
  | { kind: "letter" }
  | { kind: "stickers" }
  | { kind: "stitch" }
  | { kind: "tune" }
  | { kind: "keychain" }
  | { kind: "media"; index: number }
  | null;

const DRIFTS = [5, 5.8, 6.6, 5.4, 6.2, 7];

function countdownText(unlockAt: string): string {
  const ms = new Date(unlockAt).getTime() - Date.now();
  if (ms <= 0) return "any moment now…";
  const h = Math.floor(ms / 3600000);
  const m = Math.floor((ms % 3600000) / 60000);
  const s = Math.floor((ms % 60000) / 1000);
  return `${String(h).padStart(2, "0")}h ${String(m).padStart(2, "0")}m ${String(s).padStart(2, "0")}s`;
}

function StitchHoop({ cells }: { cells: [number, number, string][] }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (ref.current) renderStitchCanvas(ref.current, cells, { cellPx: 20 });
  }, [cells]);
  return (
    <div className="p-5 rounded-full"
      style={{ background: "radial-gradient(circle at 32% 26%, #d9b98c, #b08d5e 60%, #8f6f45)", boxShadow: "inset 0 3px 5px rgba(255,255,255,0.4), inset 0 -5px 9px rgba(60,40,20,0.45), var(--shadow-lift)" }}>
      <canvas ref={ref} className="w-[320px] h-[320px] rounded-full" />
    </div>
  );
}

function MediaFrame({ item, large = false }: { item: MediaKeepsakeItem; large?: boolean }) {
  const size = large ? "w-72" : "w-36";
  const inner =
    item.kind === "photo" && item.signedUrl ? (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={item.signedUrl} alt={item.caption} className={`w-full aspect-square object-cover ${item.frame === "vintage" ? "sepia-[0.35] saturate-[0.85]" : ""}`} />
    ) : item.kind === "vector" ? (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={`data:image/svg+xml;utf8,${encodeURIComponent(item.svgMarkup ?? "")}`} alt={item.caption} className="w-full aspect-square object-contain bg-white p-2" />
    ) : item.kind === "audio" && item.signedUrl ? (
      <div className="w-full aspect-square grid place-items-center bg-sheet px-2">
        <audio controls src={item.signedUrl} className="w-full" />
      </div>
    ) : (
      <div className="w-full aspect-square grid place-items-center bg-sheet font-script text-3xl">❀</div>
    );

  if (item.frame === "film") {
    return (
      <div className={`${size} bg-[#1e1c1a] p-2 rounded-sm`} style={{ boxShadow: "var(--shadow-card)" }}>
        <div className="flex justify-between px-1 pb-1">{Array.from({ length: 6 }).map((_, i) => <span key={i} className="w-2 h-2 bg-sheet/70 rounded-[2px]" />)}</div>
        {inner}
        <p className="font-hand text-sheet/90 text-center text-sm pt-1 truncate">{item.caption}</p>
      </div>
    );
  }
  if (item.frame === "postcard") {
    return (
      <div className={`${size} bg-[#fffdf6] text-[#26201c] p-2 torn-bottom`} style={{ boxShadow: "var(--shadow-card)" }}>
        {inner}
        <p className="font-hand text-center text-sm pt-1 pb-2 truncate">{item.caption}</p>
      </div>
    );
  }
  return (
    <div className={`${size} bg-white text-[#26201c] p-2 pb-6`} style={{ boxShadow: "var(--shadow-card)", transform: item.frame === "vintage" ? "rotate(1.2deg)" : "rotate(-1deg)" }}>
      {inner}
      <p className="font-hand text-center text-base pt-1.5 truncate">{item.caption || item.dateLabel || ""}</p>
    </div>
  );
}

export default function Unboxing({ slug }: { slug: string }) {
  const [phase, setPhase] = useState<Phase>("loading");
  const [meta, setMeta] = useState<BoxMeta | null>(null);
  const [result, setResult] = useState<UnlockResult | null>(null);
  const [key, setKey] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [countdown, setCountdown] = useState("");
  const [openItem, setOpenItem] = useState<OpenItem>(null);
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [letterOpen, setLetterOpen] = useState(false);
  const [tunePlaying, setTunePlaying] = useState(false);
  const seqRef = useRef<SequenceHandle | null>(null);
  const songRef = useRef<HTMLAudioElement | null>(null);
  const unlockAtRef = useRef<string | null>(null);

  useEffect(() => {
    let alive = true;
    void (async () => {
      try {
        const res = await fetch(`/api/boxes/${slug}/meta`);
        if (res.status === 404) { if (alive) setPhase("missing"); return; }
        const data = await res.json();
        if (!alive) return;
        if (data.status === "burned") { setPhase("burned"); return; }
        setMeta(data as BoxMeta);
        if (data.lifecycleMode === "midnight" && data.unlockAt && Date.now() < new Date(data.unlockAt).getTime() && !data.allowEarlyWithKey) {
          unlockAtRef.current = data.unlockAt;
          setPhase("countdown");
        } else {
          setPhase("sealed");
        }
      } catch {
        if (alive) setPhase("missing");
      }
    })();
    return () => { alive = false; };
  }, [slug]);

  useEffect(() => {
    if (phase !== "countdown" || !unlockAtRef.current) return;
    const tick = () => {
      const at = unlockAtRef.current!;
      setCountdown(countdownText(at));
      if (Date.now() >= new Date(at).getTime()) setPhase("sealed");
    };
    tick();
    const t = window.setInterval(tick, 1000);
    return () => window.clearInterval(t);
  }, [phase]);

  useEffect(() => {
    return () => {
      seqRef.current?.stop();
      songRef.current?.pause();
    };
  }, []);

  const unlock = useCallback(async () => {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const res = await fetch(`/api/boxes/${slug}/unlock`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ key }),
      });
      const data = await res.json();
      if (res.status === 423) {
        unlockAtRef.current = data.unlockAt;
        setPhase("countdown");
        return;
      }
      if (res.status === 410) { setPhase("burned"); return; }
      if (!res.ok) { setError(data.error ?? "that key doesn't fit this lock"); return; }
      setResult(data as UnlockResult);
      setPhase("unlocked");
    } catch {
      setError("the shelf is unreachable — try again in a moment");
    } finally {
      setBusy(false);
    }
  }, [busy, key, slug]);

  const takeCopy = async () => {
    if (!result || saving) return;
    setSaving(true);
    try {
      const blob = await buildKeepsakeZip(result, slug);
      downloadBlob(blob, `a-little-love-${slug}.zip`);
      setSaved(true);
    } catch {
      setError("the copy couldn't be packed — try again");
    } finally {
      setSaving(false);
    }
  };

  const tuckAway = async () => {
    if (!result || busy) return;
    setBusy(true);
    try {
      await fetch(`/api/boxes/${slug}/burn`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ unlockSessionToken: result.unlockSessionToken }),
      });
      seqRef.current?.stop();
      songRef.current?.pause();
      setPhase("burned");
    } finally {
      setBusy(false);
    }
  };

  const playTune = () => {
    if (!result?.payload.tune) return;
    const t = result.payload.tune;
    if (tunePlaying) {
      seqRef.current?.stop();
      songRef.current?.pause();
      setTunePlaying(false);
      return;
    }
    if (t.mode === "song" && t.song) {
      const audio = new Audio(t.song.audioUrl);
      audio.onended = () => setTunePlaying(false);
      void audio.play();
      songRef.current = audio;
    } else if (t.notes) {
      seqRef.current = playMusicBox(t.notes, { loop: true });
    }
    setTunePlaying(true);
  };

  if (phase === "loading") {
    return <main className="min-h-dvh grid place-items-center"><p className="slip text-faint">finding your parcel…</p></main>;
  }
  if (phase === "missing") {
    return (
      <main className="min-h-dvh grid place-items-center px-6 text-center">
        <div><p className="font-script text-4xl mb-3">no parcel on this shelf</p>
        <p className="text-muted text-sm">double-check the code with whoever sent it.</p></div>
      </main>
    );
  }
  if (phase === "burned") {
    return (
      <main className="min-h-dvh grid place-items-center px-6 text-center">
        <div className="pk-in"><p className="font-script text-4xl mb-3">tucked away</p>
        <p className="text-muted text-sm">this parcel has already been unwrapped and tucked away.</p></div>
      </main>
    );
  }

  const payload = result?.payload;
  const looseItems: { id: string; label: string; node: React.ReactNode; open: () => void }[] = [];
  if (payload) {
    if (payload.letter) looseItems.push({
      id: "letter", label: "a letter",
      node: <div className="bg-[#efe4d2] text-[#26201c] w-36 h-24 rounded grid place-items-center font-script text-2xl" style={{ boxShadow: "var(--shadow-card)" }}>for you</div>,
      open: () => { setOpenItem({ kind: "letter" }); setLetterOpen(false); window.setTimeout(() => setLetterOpen(true), 350); },
    });
    if (payload.stickers.length > 0) looseItems.push({
      id: "stickers", label: "sticker pack",
      node: <div className="flex gap-1">{payload.stickers.slice(0, 3).map((s) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img key={s.id} alt="" src={stickerImageSrc(s)} className="w-12 h-12 object-contain" />
      ))}</div>,
      open: () => setOpenItem({ kind: "stickers" }),
    });
    if (payload.stitch) looseItems.push({
      id: "stitch", label: "stitched cloth",
      node: <StitchHoop cells={payload.stitch.cells} />,
      open: () => setOpenItem({ kind: "stitch" }),
    });
    if (payload.tune) looseItems.push({
      id: "tune", label: "a cassette",
      node: <Cassette color={payload.tune.cassetteColor} label={payload.tune.dedication || "press play"} spinning={false} coverUrl={payload.tune.song?.coverUrl} />,
      open: () => setOpenItem({ kind: "tune" }),
    });
    if (payload.keychain) looseItems.push({
      id: "keychain", label: "a keychain",
      node: <KeychainCharm item={payload.keychain} />,
      open: () => setOpenItem({ kind: "keychain" }),
    });
    payload.media.forEach((m, index) => looseItems.push({
      id: `media-${m.id}`, label: m.caption || "a keepsake",
      node: <MediaFrame item={m} />,
      open: () => setOpenItem({ kind: "media", index }),
    }));
  }

  return (
    <main className="min-h-dvh px-6 py-12 flex flex-col items-center">
      {(phase === "sealed" || phase === "countdown" || phase === "unlocked") && (
        <div className="fade flex flex-col items-center">
          <Parcel3D
            toName={meta?.toName ?? "you"}
            fromName={meta?.fromName}
            paper={(meta?.paperStyle ?? "cream") as PaperStyle}
            tape={(meta?.tapeStyle ?? "petal") as TapeStyle}
            wax={(meta?.waxSeal ?? "LOVE ♥") as WaxSeal}
            interactive={phase === "unlocked"}
            onTap={() => phase === "unlocked" && setPhase("opened")}
          />
          {phase === "sealed" && meta && meta.lockMode !== "none" && (
            <div className="text-center mt-2 pk-in">
              <p className="slip text-muted mb-3">whisper the key to slit the tape</p>
              <input
                value={key}
                onChange={(e) => setKey(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && void unlock()}
                type="password"
                placeholder={meta.lockMode === "name_match" ? "your name…" : "the secret key…"}
                className="bg-transparent border-b border-ink/30 focus:border-ink/70 outline-none py-2 text-center font-slip tracking-widest w-64"
              />
              {meta.passkeyHint && <p className="font-hand text-lg text-muted mt-2">hint: {meta.passkeyHint}</p>}
              {error && <p className="text-berry text-xs mt-2">{error}</p>}
              <button type="button" className="quiet-pill !text-ink !border-ink/40 mt-4 !px-6 !py-2.5" onClick={() => void unlock()} disabled={busy}>
                {busy ? "trying the lock…" : "unlock ❀"}
              </button>
            </div>
          )}
          {phase === "sealed" && meta?.lockMode === "none" && (
            <button type="button" className="quiet-pill !text-ink !border-ink/40 mt-2 !px-6 !py-2.5" onClick={() => void unlock()} disabled={busy}>
              {busy ? "…" : "it's addressed to you — open it"}
            </button>
          )}
          {phase === "countdown" && (
            <div className="text-center mt-2 pk-in">
              <p className="slip text-muted">sealed until midnight — opens in {countdown}</p>
              <p className="font-hand text-xl text-muted mt-2">a time capsule for the new year ✨</p>
            </div>
          )}
          {phase === "unlocked" && (
            <p className="slip text-muted mt-2 pk-in">tap the parcel to slit it open</p>
          )}
        </div>
      )}

      {phase === "opened" && payload && (
        <div className="w-full max-w-4xl flex flex-col items-center">
          <Parcel3D
            toName={meta?.toName ?? "you"}
            paper={(meta?.paperStyle ?? "cream") as PaperStyle}
            tape={(meta?.tapeStyle ?? "petal") as TapeStyle}
            wax={(meta?.waxSeal ?? "LOVE ♥") as WaxSeal}
            opened
          />
          <p className="font-script text-4xl mt-2 mb-8 lift">everything inside, for {result?.toName}</p>

          {result?.lifecycleMode === "ephemeral" && (
            <div className="text-center mb-8 pk-in">
              <p className="font-hand text-xl text-muted">
                for your eyes now — once you tuck it away, this parcel won&apos;t stay on the shelf
              </p>
            </div>
          )}

          <div className="flex flex-wrap gap-10 justify-center items-end mb-12">
            {looseItems.map((item, i) => (
              <button
                key={item.id}
                type="button"
                onClick={item.open}
                className="loose pk-drift flex flex-col items-center gap-3 bg-transparent border-0 cursor-pointer"
                style={{ ["--drift-dur" as string]: `${DRIFTS[i % DRIFTS.length]}s`, ["--drift-delay" as string]: `${i * 0.7}s` }}
              >
                {item.node}
                <span className="font-script text-2xl text-muted">{item.label}</span>
              </button>
            ))}
          </div>

          <div className="flex flex-col items-center gap-3 pb-16">
            <button type="button" className="quiet-pill !text-ink !border-ink/40 !text-xs !px-7 !py-3" onClick={() => void takeCopy()} disabled={saving}>
              {saved ? "saved ✓" : saving ? "packing your copy…" : "↓ take a copy home"}
            </button>
            {result?.lifecycleMode === "ephemeral" && (
              <button type="button" className="quiet-pill" onClick={() => void tuckAway()} disabled={busy}>
                tuck away &amp; close
              </button>
            )}
            {error && <p className="text-berry text-xs">{error}</p>}
          </div>
        </div>
      )}

      {openItem && payload && (
        <div className="fixed inset-0 z-40 bg-scrim studio-scrim overflow-y-auto" onClick={() => { setOpenItem(null); seqRef.current?.stop(); songRef.current?.pause(); setTunePlaying(false); }}>
          <div className="max-w-3xl mx-auto px-6 py-12" onClick={(e) => e.stopPropagation()}>
            <div className="flex justify-end mb-4">
              <button type="button" className="quiet-pill" onClick={() => { setOpenItem(null); seqRef.current?.stop(); songRef.current?.pause(); setTunePlaying(false); }}>
                back to the table
              </button>
            </div>

            {openItem.kind === "letter" && payload.letter && (
              <div className="grid place-items-center">
                <Envelope letter={payload.letter} open={letterOpen} />
                <button type="button" className="quiet-pill mt-4" onClick={() => setLetterOpen(!letterOpen)}>
                  {letterOpen ? "tuck it back in" : "open the flap"}
                </button>
              </div>
            )}

            {openItem.kind === "stickers" && (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-6 justify-items-center">
                {payload.stickers.map((s) => (
                  <div key={s.id} className="relative w-44 h-44 grid place-items-center group"
                    style={{ filter: "drop-shadow(0 10px 16px rgba(0,0,0,0.3))" }}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img alt={s.label ?? "sticker"}
                      src={stickerImageSrc(s)}
                      className="w-full h-full object-contain" />
                    {s.finish !== "matte" && (
                      <div className="absolute inset-0 opacity-0 group-hover:opacity-60 transition-opacity pointer-events-none"
                        style={{
                          background: s.finish === "holo"
                            ? "conic-gradient(from 40deg, #ff9aa2, #ffd97a, #9be89b, #7fd4ff, #c9a2ff, #ff9aa2)"
                            : "linear-gradient(115deg, transparent 30%, rgba(255,255,255,0.8) 48%, transparent 62%)",
                          mixBlendMode: s.finish === "holo" ? "color-dodge" : "screen",
                        }} />
                    )}
                  </div>
                ))}
              </div>
            )}

            {openItem.kind === "stitch" && payload.stitch && (
              <div className="grid place-items-center gap-4">
                <StitchHoop cells={payload.stitch.cells} />
                <p className="font-script text-3xl text-muted">
                  {payload.stitch.emojiSource ? `${payload.stitch.emojiSource} in thread` : payload.stitch.motifName ?? "stitched by hand"}
                </p>
              </div>
            )}

            {openItem.kind === "tune" && payload.tune && (
              <div className="grid place-items-center gap-5">
                <Cassette color={payload.tune.cassetteColor}
                  label={payload.tune.song ? `${payload.tune.song.title} — ${payload.tune.song.artist}` : payload.tune.dedication || "a little tune"}
                  spinning={tunePlaying} coverUrl={payload.tune.song?.coverUrl} />
                <button type="button" className="quiet-pill !text-ink !border-ink/40 !px-6 !py-2.5" onClick={playTune}>
                  {tunePlaying ? "■ stop" : "▶ press play"}
                </button>
                {payload.tune.dedication && <p className="font-hand text-2xl text-center">“{payload.tune.dedication}”</p>}
                {payload.tune.song?.externalUrl && (
                  <a href={payload.tune.song.externalUrl} target="_blank" rel="noopener noreferrer" className="quiet-pill">
                    open the full song ↗
                  </a>
                )}
              </div>
            )}

            {openItem.kind === "keychain" && payload.keychain && (
              <div className="grid place-items-center gap-4 py-8">
                <KeychainCharm item={payload.keychain} />
                <p className="slip text-faint">tilt it · tap to shake</p>
              </div>
            )}

            {openItem.kind === "media" && payload.media[openItem.index] && (
              <div className="grid place-items-center gap-4">
                <MediaFrame item={payload.media[openItem.index]} large />
                {payload.media[openItem.index].dateLabel && (
                  <p className="slip text-faint">{payload.media[openItem.index].dateLabel}</p>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </main>
  );
}
