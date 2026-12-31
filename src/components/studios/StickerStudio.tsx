"use client";

import { useEffect, useRef, useState } from "react";
import StudioShell from "./StudioShell";
import { sanitizeSvg, wrapDieCut } from "@/lib/sanitizeSvg";
import { stickerImageSrc, strokesToDieCutSvg } from "@/lib/stickerRender";
import type { StickerItem } from "@/lib/schemas";

const INK_COLORS = ["#26201c", "#a8443f", "#c69f59", "#556b52", "#7fa8c9", "#7d4a66", "#e8b4b8", "#b06a3b"];
const NIBS = [2.5, 5, 9];
const FILTERS = [
  { id: "all", label: "All" },
  { id: "emoji3d", label: "3D Emojis" },
  { id: "handdrawn", label: "Hand-Drawn" },
  { id: "cozy", label: "Flowers & Cozy" },
  { id: "nye", label: "New Year" },
];
const FINISHES: StickerItem["finish"][] = ["gloss", "holo", "matte"];

type Tab = "draw" | "search" | "upload";

function newId(): string {
  return Math.random().toString(36).slice(2, 10);
}

function drawStrokes(
  c: CanvasRenderingContext2D,
  strokes: [number, number, number[]][],
  size: number
) {
  c.clearRect(0, 0, size, size);
  c.lineCap = "round";
  c.lineJoin = "round";
  for (const pass of [0, 1]) {
    for (const [colorIdx, widthIdx, pts] of strokes) {
      c.strokeStyle = pass === 0 ? "#fffdf8" : INK_COLORS[colorIdx];
      c.lineWidth = NIBS[widthIdx] + (pass === 0 ? 14 : 0);
      c.beginPath();
      for (let i = 0; i < pts.length; i += 2) {
        if (i === 0) c.moveTo(pts[i], pts[i + 1]);
        else c.lineTo(pts[i], pts[i + 1]);
      }
      c.stroke();
    }
  }
}

export default function StickerStudio({
  initial,
  blobs,
  setBlob,
  onSave,
  onClose,
}: {
  initial: StickerItem[];
  blobs: Record<string, Blob>;
  setBlob: (id: string, blob: Blob | null) => void;
  onSave: (items: StickerItem[]) => void;
  onClose: () => void;
}) {
  const [stickers, setStickers] = useState<StickerItem[]>(initial);
  const [tab, setTab] = useState<Tab>("draw");
  const [finish, setFinish] = useState<StickerItem["finish"]>("gloss");
  const [previewId, setPreviewId] = useState<string | null>(null);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const strokesRef = useRef<[number, number, number[]][]>([]);
  const redoRef = useRef<[number, number, number[]][]>([]);
  const drawingRef = useRef(false);
  const [colorIdx, setColorIdx] = useState(0);
  const [widthIdx, setWidthIdx] = useState(1);
  const [eraser, setEraser] = useState(false);

  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");
  const [icons, setIcons] = useState<string[]>([]);
  const [searching, setSearching] = useState(false);
  const searchTimer = useRef(0);

  const previewRef = useRef<HTMLDivElement>(null);

  const redraw = () => {
    const c = canvasRef.current?.getContext("2d");
    if (c) drawStrokes(c, strokesRef.current, 512);
  };

  useEffect(() => {
    if (tab === "draw") redraw();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab]);

  const pointerPos = (e: React.PointerEvent): [number, number] => {
    const rect = canvasRef.current!.getBoundingClientRect();
    return [((e.clientX - rect.left) / rect.width) * 512, ((e.clientY - rect.top) / rect.height) * 512];
  };

  const onDown = (e: React.PointerEvent) => {
    e.preventDefault();
    canvasRef.current?.setPointerCapture(e.pointerId);
    drawingRef.current = true;
    redoRef.current = [];
    const [x, y] = pointerPos(e);
    if (eraser) {
      strokesRef.current = strokesRef.current.filter(([, , pts]) => {
        for (let i = 0; i < pts.length; i += 2) {
          if (Math.hypot(pts[i] - x, pts[i + 1] - y) < 22) return false;
        }
        return true;
      });
      redraw();
      return;
    }
    strokesRef.current.push([colorIdx, widthIdx, [x, y]]);
    redraw();
  };
  const onMove = (e: React.PointerEvent) => {
    if (!drawingRef.current) return;
    const [x, y] = pointerPos(e);
    if (eraser) {
      strokesRef.current = strokesRef.current.filter(([, , pts]) => {
        for (let i = 0; i < pts.length; i += 2) {
          if (Math.hypot(pts[i] - x, pts[i + 1] - y) < 22) return false;
        }
        return true;
      });
    } else {
      const cur = strokesRef.current[strokesRef.current.length - 1];
      if (cur && cur[2].length < 4000) cur[2].push(x, y);
    }
    redraw();
  };
  const onUp = () => {
    drawingRef.current = false;
  };

  const addSticker = (s: StickerItem) => {
    if (stickers.length >= 6) return;
    setStickers((prev) => [...prev, { ...s, finish }]);
    setPreviewId(s.id);
  };

  const keepDrawing = () => {
    if (strokesRef.current.length === 0) return;
    const id = newId();
    const strokesCopy = JSON.parse(JSON.stringify(strokesRef.current)) as [number, number, number[]][];
    addSticker({ id, source: "drawn", finish, strokes: strokesCopy, svgMarkup: strokesToDieCutSvg(strokesCopy) });
    strokesRef.current = [];
    redraw();
  };

  const runSearch = (q: string, f: string) => {
    window.clearTimeout(searchTimer.current);
    if (q.trim().length < 1) {
      setIcons([]);
      return;
    }
    searchTimer.current = window.setTimeout(async () => {
      setSearching(true);
      try {
        const res = await fetch(`/api/stickers/search?q=${encodeURIComponent(q)}&filter=${f}`);
        const data = await res.json();
        setIcons(data.icons ?? []);
      } catch {
        setIcons([]);
      } finally {
        setSearching(false);
      }
    }, 350);
  };

  const pickIcon = async (icon: string) => {
    if (stickers.length >= 6) return;
    const [prefix, name] = icon.split(":");
    try {
      const res = await fetch(`https://api.iconify.design/${prefix}/${name}.svg`);
      const raw = await res.text();
      const wrapped = wrapDieCut(raw);
      if (!wrapped) return;
      addSticker({ id: newId(), source: "iconify", finish, svgMarkup: wrapped, label: name });
    } catch {
      /* search result unavailable */
    }
  };

  const onUpload = async (file: File) => {
    if (stickers.length >= 6) return;
    const id = newId();
    if (file.type === "image/svg+xml") {
      const clean = sanitizeSvg(await file.text());
      const wrapped = clean ? wrapDieCut(clean) : null;
      if (wrapped) addSticker({ id, source: "upload", finish, svgMarkup: wrapped });
      return;
    }
    if (!["image/png", "image/webp", "image/jpeg"].includes(file.type)) return;
    const bmp = await createImageBitmap(file);
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 512;
    const c = canvas.getContext("2d")!;
    c.fillStyle = "#fffdf8";
    c.beginPath();
    c.roundRect(8, 8, 496, 496, 40);
    c.fill();
    const scale = Math.min(468 / bmp.width, 468 / bmp.height);
    const w = bmp.width * scale;
    const h = bmp.height * scale;
    c.drawImage(bmp, (512 - w) / 2, (512 - h) / 2, w, h);
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/png"));
    if (!blob) return;
    setBlob(id, blob);
    addSticker({ id, source: "upload", finish });
  };

  const removeSticker = (id: string) => {
    setStickers((prev) => prev.filter((s) => s.id !== id));
    setBlob(id, null);
    if (previewId === id) setPreviewId(null);
  };

  const preview = stickers.find((s) => s.id === previewId) ?? stickers[stickers.length - 1];
  const previewSrc = preview ? stickerImageSrc(preview, blobs[preview.id]) || null : null;

  const onSheen = (e: React.PointerEvent) => {
    const el = previewRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    el.style.setProperty("--mx", `${((e.clientX - rect.left) / rect.width) * 100}%`);
    el.style.setProperty("--my", `${((e.clientY - rect.top) / rect.height) * 100}%`);
  };

  return (
    <StudioShell title="die-cut stickers" onClose={onClose}>
      <p className="text-muted text-sm mb-5">
        Up to six — draw them, find them, or cut out your own. Then pick how they catch the light.
      </p>

      <div className="flex gap-2 mb-6">
        {(["draw", "search", "upload"] as Tab[]).map((t) => (
          <button key={t} type="button" className={`quiet-pill ${tab === t ? "!text-ink !border-ink/40" : ""}`} onClick={() => setTab(t)}>
            {t === "draw" ? "draw by hand" : t === "search" ? "search online" : "upload a cutout"}
          </button>
        ))}
      </div>

      {tab === "draw" && (
        <div className="lift">
          <div className="flex items-center gap-2 mb-3 flex-wrap">
            {INK_COLORS.map((col, i) => (
              <button key={col} type="button" aria-label={`ink ${i}`} onClick={() => { setColorIdx(i); setEraser(false); }}
                className="w-6 h-6 rounded-full" style={{ background: col, boxShadow: colorIdx === i && !eraser ? "0 0 0 2px var(--sheet), 0 0 0 3.5px var(--ink)" : "none" }} />
            ))}
            {NIBS.map((n, i) => (
              <button key={n} type="button" className={`quiet-pill ${widthIdx === i ? "!text-ink" : ""}`} onClick={() => setWidthIdx(i)}>
                {i === 0 ? "fine" : i === 1 ? "medium" : "bold"}
              </button>
            ))}
            <button type="button" className={`quiet-pill ${eraser ? "!text-ink" : ""}`} onClick={() => setEraser(!eraser)}>eraser</button>
            <button type="button" className="quiet-pill" onClick={() => { const s = strokesRef.current.pop(); if (s) redoRef.current.push(s); redraw(); }}>undo</button>
            <button type="button" className="quiet-pill" onClick={() => { const s = redoRef.current.pop(); if (s) strokesRef.current.push(s); redraw(); }}>redo</button>
          </div>
          <canvas
            ref={canvasRef}
            width={512}
            height={512}
            className="w-full max-w-[380px] aspect-square rounded-xl bg-[#f3ede2] touch-none cursor-crosshair"
            style={{ boxShadow: "var(--shadow-card)" }}
            onPointerDown={onDown}
            onPointerMove={onMove}
            onPointerUp={onUp}
          />
          <button type="button" className="quiet-pill mt-3 !text-ink !border-ink/40" onClick={keepDrawing}>
            cut this sticker ✂
          </button>
        </div>
      )}

      {tab === "search" && (
        <div className="lift">
          <input
            value={query}
            onChange={(e) => { setQuery(e.target.value); runSearch(e.target.value, filter); }}
            placeholder="search stickers… try “sparkle”, “rose”, “cheers”"
            className="w-full max-w-md bg-transparent border-b border-ink/25 focus:border-ink/60 outline-none py-2 text-lg mb-3"
          />
          <div className="flex gap-2 flex-wrap mb-4">
            {FILTERS.map((f) => (
              <button key={f.id} type="button" className={`quiet-pill ${filter === f.id ? "!text-ink !border-ink/40" : ""}`}
                onClick={() => { setFilter(f.id); runSearch(query, f.id); }}>
                {f.label}
              </button>
            ))}
          </div>
          {searching && <p className="slip text-faint">looking through the sticker drawer…</p>}
          <div className="grid grid-cols-6 sm:grid-cols-8 gap-2">
            {icons.map((icon) => (
              <button key={icon} type="button" onClick={() => void pickIcon(icon)}
                className="aspect-square rounded-lg bg-white/70 p-2 hover:-translate-y-0.5 transition-transform"
                style={{ boxShadow: "var(--shadow-card)" }} title={icon}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`https://api.iconify.design/${icon.replace(":", "/")}.svg?height=64`} alt={icon} className="w-full h-full object-contain" loading="lazy" />
              </button>
            ))}
          </div>
        </div>
      )}

      {tab === "upload" && (
        <label className="lift block border border-dashed border-ink/30 rounded-xl p-10 text-center cursor-pointer hover:border-ink/60 transition-colors">
          <span className="font-hand text-2xl">drop a png, webp, svg or jpg here</span>
          <p className="slip text-faint mt-2">it gets a cream die-cut edge automatically</p>
          <input type="file" accept=".png,.webp,.svg,.jpg,.jpeg,image/png,image/webp,image/svg+xml,image/jpeg" className="hidden"
            onChange={(e) => { const f = e.target.files?.[0]; if (f) void onUpload(f); e.target.value = ""; }} />
        </label>
      )}

      {stickers.length > 0 && (
        <div className="mt-8">
          <p className="slip text-muted mb-3">your sticker pack · {stickers.length}/6</p>
          <div className="flex gap-3 flex-wrap mb-5">
            {stickers.map((s) => (
              <div key={s.id} className="relative">
                <button type="button" onClick={() => setPreviewId(s.id)}
                  className={`w-16 h-16 rounded-lg bg-white/70 p-1 ${previewId === s.id ? "ring-1 ring-ink/50" : ""}`}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={stickerImageSrc(s, blobs[s.id])}
                    alt="" className="w-full h-full object-contain" />
                </button>
                <button type="button" aria-label="remove sticker" onClick={() => removeSticker(s.id)}
                  className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-ink text-sheet text-xs leading-none">×</button>
              </div>
            ))}
          </div>

          <p className="slip text-muted mb-2">pick how it catches the light</p>
          <div className="flex gap-2 mb-4">
            {FINISHES.map((f) => (
              <button key={f} type="button" className={`quiet-pill ${finish === f ? "!text-ink !border-ink/40" : ""}`}
                onClick={() => { setFinish(f); setStickers((prev) => prev.map((s) => ({ ...s, finish: f }))); }}>
                {f}
              </button>
            ))}
          </div>
          {preview && previewSrc && (
            <div
              ref={previewRef}
              onPointerMove={onSheen}
              className="lift relative w-full max-w-[420px] aspect-square mx-auto grid place-items-center overflow-hidden rounded-2xl"
              style={{ filter: "drop-shadow(0 10px 16px rgba(0,0,0,0.38))", ["--mx" as string]: "50%", ["--my" as string]: "50%" }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={previewSrc} alt="sticker preview" className="w-4/5 h-4/5 object-contain relative z-10" />
              {finish === "gloss" && (
                <div className="absolute inset-0 z-20 pointer-events-none"
                  style={{ background: "radial-gradient(180px 120px at var(--mx) var(--my), rgba(255,255,255,0.55), transparent 70%)", mixBlendMode: "screen" }} />
              )}
              {finish === "holo" && (
                <div className="absolute inset-0 z-20 pointer-events-none opacity-50"
                  style={{
                    background: "conic-gradient(from 0deg at var(--mx) var(--my), #ff9aa2, #ffd97a, #9be89b, #7fd4ff, #c9a2ff, #ff9aa2)",
                    mixBlendMode: "color-dodge", filter: "saturate(1.2)",
                  }} />
              )}
            </div>
          )}
        </div>
      )}

      <div className="flex justify-center mt-8">
        <button type="button" className="quiet-pill !text-ink !border-ink/40" onClick={() => { onSave(stickers); onClose(); }}>
          keep the pack ({stickers.length})
        </button>
      </div>
    </StudioShell>
  );
}
