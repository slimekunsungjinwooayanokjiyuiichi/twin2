"use client";

import { useRef, useState } from "react";
import StudioShell from "./StudioShell";
import KeychainCharm from "@/components/KeychainCharm";
import type { KeychainItem } from "@/lib/schemas";

const TINTS = ["#e8b4b8", "#c69f59", "#9caf88", "#7fa8c9", "#9a86b8", "#a8443f"];
const MONOGRAMS = ["LOVE", "MOM", "BESTIE", "FOR YOU", "❀"];

export default function KeychainStudio({
  initial,
  onSave,
  onClose,
}: {
  initial: KeychainItem | null;
  onSave: (item: KeychainItem | null) => void;
  onClose: () => void;
}) {
  const [tint, setTint] = useState(initial?.charmTint ?? "#e8b4b8");
  const [mode, setMode] = useState<"text" | "draw">(initial?.engraving.mode ?? "text");
  const [text, setText] = useState(initial?.engraving.text ?? "LOVE");
  const [paths, setPaths] = useState<string[]>(initial?.engraving.paths ?? []);
  const drawingRef = useRef(false);
  const currentRef = useRef<string>("");
  const plateRef = useRef<SVGSVGElement>(null);

  const platePos = (e: React.PointerEvent): [number, number] => {
    const rect = plateRef.current!.getBoundingClientRect();
    return [((e.clientX - rect.left) / rect.width) * 560, ((e.clientY - rect.top) / rect.height) * 360];
  };

  const onDown = (e: React.PointerEvent) => {
    if (mode !== "draw") return;
    plateRef.current?.setPointerCapture(e.pointerId);
    drawingRef.current = true;
    const [x, y] = platePos(e);
    currentRef.current = `M ${x.toFixed(1)} ${y.toFixed(1)}`;
    setPaths((p) => [...p, currentRef.current]);
  };
  const onMove = (e: React.PointerEvent) => {
    if (!drawingRef.current || mode !== "draw") return;
    const [x, y] = platePos(e);
    currentRef.current += ` L ${x.toFixed(1)} ${y.toFixed(1)}`;
    setPaths((p) => [...p.slice(0, -1), currentRef.current]);
  };
  const onUp = () => { drawingRef.current = false; };

  const item: KeychainItem = {
    charmTint: tint,
    engraving: mode === "text" ? { mode, text: text.slice(0, 12) } : { mode, paths },
  };

  return (
    <StudioShell title="resin keychain" onClose={onClose}>
      <p className="text-muted text-sm mb-5">
        A frosted resin charm on a ball chain. Tilt it, shake it, then press the foil.
      </p>

      <div className="flex gap-2 mb-5 flex-wrap">
        {TINTS.map((t) => (
          <button key={t} type="button" aria-label={`tint ${t}`} onClick={() => setTint(t)}
            className="w-7 h-7 rounded-full transition-transform hover:scale-110"
            style={{ background: t, boxShadow: tint === t ? "0 0 0 2px var(--sheet), 0 0 0 4px var(--ink)" : "inset 0 0 0 1px rgba(0,0,0,0.12)" }} />
        ))}
      </div>

      <KeychainCharm item={item} />

      <div className="mt-8">
        <div className="flex gap-2 mb-4">
          <button type="button" className={`quiet-pill ${mode === "text" ? "!text-ink !border-ink/40" : ""}`} onClick={() => setMode("text")}>
            type a monogram
          </button>
          <button type="button" className={`quiet-pill ${mode === "draw" ? "!text-ink !border-ink/40" : ""}`} onClick={() => setMode("draw")}>
            press the foil by hand
          </button>
        </div>

        {mode === "text" ? (
          <div className="flex items-center gap-3 flex-wrap">
            <input
              value={text}
              onChange={(e) => setText(e.target.value.toUpperCase().slice(0, 12))}
              className="bg-transparent border-b border-ink/25 focus:border-ink/60 outline-none py-1 w-36 text-xl tracking-widest font-slip"
              placeholder="LOVE"
            />
            {MONOGRAMS.map((m) => (
              <button key={m} type="button" className="quiet-pill" onClick={() => setText(m)}>{m}</button>
            ))}
          </div>
        ) : (
          <div>
            <svg
              ref={plateRef}
              viewBox="0 0 560 360"
              className="w-full max-w-[560px] rounded-xl touch-none cursor-crosshair"
              onPointerDown={onDown}
              onPointerMove={onMove}
              onPointerUp={onUp}
            >
              <defs>
                <linearGradient id="pkCore" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0" stopColor="#8a6d3b" />
                  <stop offset="0.45" stopColor="#f6e2b3" />
                  <stop offset="0.7" stopColor="#c69f59" />
                  <stop offset="1" stopColor="#8a6d3b" />
                </linearGradient>
              </defs>
              <rect width="560" height="360" rx="16" fill="#c9c2b6" />
              <rect width="560" height="360" rx="16" fill="#b9b0a2" opacity="0.4" />
              {paths.map((d, i) => (
                <g key={i}>
                  <path d={d} stroke="rgba(25,20,16,0.55)" strokeWidth="8.5" fill="none" strokeLinecap="round" />
                  <path d={d} stroke="url(#pkCore)" strokeWidth="6" fill="none" strokeLinecap="round"
                    style={{ filter: "drop-shadow(0 1px 1px rgba(255,255,255,0.5)) drop-shadow(0 -1px 1px rgba(0,0,0,0.45))" }} />
                  <path d={d} stroke="rgba(255,255,255,0.65)" strokeWidth="1.5" fill="none" strokeLinecap="round" transform="translate(-0.7 -0.9)" />
                </g>
              ))}
            </svg>
            <button type="button" className="quiet-pill mt-2" onClick={() => setPaths([])}>polish the plate clean</button>
          </div>
        )}
      </div>

      <div className="flex justify-center gap-3 mt-8">
        <button type="button" className="quiet-pill !text-ink !border-ink/40" onClick={() => { onSave(item); onClose(); }}>
          keep this charm
        </button>
        {initial && (
          <button type="button" className="quiet-pill" onClick={() => { onSave(null); onClose(); }}>remove charm</button>
        )}
      </div>
    </StudioShell>
  );
}
