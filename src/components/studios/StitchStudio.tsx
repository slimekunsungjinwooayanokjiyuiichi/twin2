"use client";

import { useEffect, useRef, useState } from "react";
import StudioShell from "./StudioShell";
import {
  FLOSS,
  MOTIF_NAMES,
  motifCells,
  emojiToStitches,
  EMOJI_GROUPS,
  renderStitchCanvas,
} from "@/lib/emojiStitch";
import type { StitchItem } from "@/lib/schemas";

export default function StitchStudio({
  initial,
  onSave,
  onClose,
}: {
  initial: StitchItem | null;
  onSave: (item: StitchItem | null) => void;
  onClose: () => void;
}) {
  const [cells, setCells] = useState<StitchItem["cells"]>(initial?.cells ?? motifCells("Rose"));
  const [motifName, setMotifName] = useState<string | undefined>(initial?.motifName ?? "Rose");
  const [emojiSource, setEmojiSource] = useState<string | undefined>(initial?.emojiSource);
  const [flossIdx, setFlossIdx] = useState(0);
  const [exactColors, setExactColors] = useState(false);
  const [emojiInput, setEmojiInput] = useState("");
  const [hoop, setHoop] = useState(true);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (canvasRef.current) renderStitchCanvas(canvasRef.current, cells, { cellPx: 20 });
  }, [cells]);

  const convertEmoji = (emoji: string) => {
    const trimmed = [...emoji.trim()][0];
    if (!trimmed) return;
    const next = emojiToStitches(trimmed, exactColors);
    if (next.length === 0) return;
    setCells(next);
    setEmojiSource(trimmed);
    setMotifName(undefined);
  };

  const onCanvasClick = (e: React.MouseEvent) => {
    const rect = canvasRef.current!.getBoundingClientRect();
    const x = Math.floor(((e.clientX - rect.left) / rect.width) * 16);
    const y = Math.floor(((e.clientY - rect.top) / rect.height) * 16);
    if (x < 0 || x > 15 || y < 0 || y > 15) return;
    setCells((prev) => {
      const existing = prev.findIndex(([cx, cy]) => cx === x && cy === y);
      if (existing >= 0) {
        const copy = [...prev];
        if (copy[existing][2] === FLOSS[flossIdx].hex) copy.splice(existing, 1);
        else copy[existing] = [x, y, FLOSS[flossIdx].hex];
        return copy;
      }
      return [...prev, [x, y, FLOSS[flossIdx].hex]];
    });
    setMotifName(undefined);
    setEmojiSource(undefined);
  };

  return (
    <StudioShell title="cross-stitch cloth" onClose={onClose}>
      <p className="text-muted text-sm mb-5">
        Pick a botanical motif, stitch any emoji into thread, or tap the cloth cell by cell.
      </p>

      <div className="flex gap-2 flex-wrap mb-4">
        {MOTIF_NAMES.map((name) => (
          <button key={name} type="button"
            className={`quiet-pill ${motifName === name ? "!text-ink !border-ink/40" : ""}`}
            onClick={() => { setCells(motifCells(name)); setMotifName(name); setEmojiSource(undefined); }}>
            {name}
          </button>
        ))}
      </div>

      <div className="mb-4">
        <p className="slip text-muted mb-2">any emoji → thread</p>
        {EMOJI_GROUPS.map((g) => (
          <div key={g.label} className="flex items-center gap-1.5 flex-wrap mb-2">
            <span className="slip text-faint w-40">{g.label}</span>
            {g.emojis.map((e) => (
              <button key={e} type="button" className="text-xl hover:scale-125 transition-transform"
                onClick={() => convertEmoji(e)} title={`stitch ${e}`}>
                {e}
              </button>
            ))}
          </div>
        ))}
        <div className="flex items-center gap-3 mt-2 flex-wrap">
          <input
            value={emojiInput}
            onChange={(e) => setEmojiInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && convertEmoji(emojiInput)}
            placeholder="paste any emoji…"
            className="bg-transparent border-b border-ink/25 focus:border-ink/60 outline-none py-1 w-40 text-lg"
          />
          <button type="button" className="quiet-pill" onClick={() => convertEmoji(emojiInput)}>stitch it</button>
          <label className="slip text-muted flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={exactColors} onChange={(e) => setExactColors(e.target.checked)} />
            {exactColors ? "exact emoji colors" : "floss palette match"}
          </label>
        </div>
      </div>

      <div className="flex gap-1.5 flex-wrap mb-5">
        {FLOSS.map((f, i) => (
          <button key={f.hex} type="button" title={f.name} aria-label={f.name}
            onClick={() => setFlossIdx(i)} className="w-7 h-7 rounded-full transition-transform hover:scale-110"
            style={{ background: f.hex, boxShadow: flossIdx === i ? "0 0 0 2px var(--sheet), 0 0 0 4px var(--ink)" : "inset 0 0 0 1px rgba(0,0,0,0.12)" }} />
        ))}
        <button type="button" className={`quiet-pill ml-3 ${hoop ? "!text-ink" : ""}`} onClick={() => setHoop(!hoop)}>
          {hoop ? "in the hoop" : "flat cloth"}
        </button>
        <button type="button" className="quiet-pill" onClick={() => { setCells([]); setMotifName(undefined); setEmojiSource(undefined); }}>
          unpick all
        </button>
      </div>

      <div className="grid place-items-center">
        <div className={hoop ? "hoop" : ""}>
          <canvas
            ref={canvasRef}
            onClick={onCanvasClick}
            className="w-[320px] h-[320px] cursor-pointer rounded-sm"
            style={{ boxShadow: hoop ? "none" : "var(--shadow-card)" }}
          />
        </div>
      </div>
      <p className="slip text-faint text-center mt-3">tap a cell to stitch · tap again to unpick</p>

      <div className="flex justify-center gap-3 mt-6">
        <button type="button" className="quiet-pill !text-ink !border-ink/40"
          onClick={() => { onSave(cells.length > 0 ? { gridSize: 16, cells, motifName, emojiSource } : null); onClose(); }}>
          {cells.length > 0 ? "keep this cloth" : "leave it out"}
        </button>
        {initial && (
          <button type="button" className="quiet-pill" onClick={() => { onSave(null); onClose(); }}>remove cloth</button>
        )}
      </div>

      <style jsx>{`
        .hoop {
          padding: 22px;
          border-radius: 999px;
          background: radial-gradient(circle at 32% 26%, #d9b98c, #b08d5e 60%, #8f6f45);
          box-shadow: inset 0 3px 5px rgba(255,255,255,0.4), inset 0 -5px 9px rgba(60,40,20,0.45), 0 18px 34px -22px rgba(80,60,70,0.7);
        }
        .hoop canvas { border-radius: 999px; }
      `}</style>
    </StudioShell>
  );
}
