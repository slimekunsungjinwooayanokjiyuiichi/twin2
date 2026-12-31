"use client";

import { useRef, useState } from "react";
import StudioShell from "./StudioShell";
import { sanitizeSvg } from "@/lib/sanitizeSvg";
import { getBlobUrl } from "@/lib/blobUrl";
import type { MediaKeepsakeItem } from "@/lib/schemas";

const FRAMES: { id: MediaKeepsakeItem["frame"]; label: string }[] = [
  { id: "polaroid", label: "Polaroid White" },
  { id: "film", label: "Film Strip" },
  { id: "postcard", label: "Torn-Edge Postcard" },
  { id: "vintage", label: "Vintage Warm Tint" },
];

function newId(): string {
  return Math.random().toString(36).slice(2, 10);
}

async function compressPhoto(file: File): Promise<Blob | null> {
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, 1200 / Math.max(bmp.width, bmp.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bmp.width * scale);
  canvas.height = Math.round(bmp.height * scale);
  const c = canvas.getContext("2d")!;
  c.drawImage(bmp, 0, 0, canvas.width, canvas.height);
  const webp = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/webp", 0.78));
  if (webp && webp.type === "image/webp") return webp;
  return new Promise<Blob | null>((r) => canvas.toBlob(r, "image/jpeg", 0.78));
}

function pocketCardSvg(note: string): string {
  const lines = note.match(/.{1,26}(\s|$)|.{1,26}/g) ?? [note];
  const escaped = lines
    .slice(0, 6)
    .map((l) => l.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"));
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" width="480" height="320" viewBox="0 0 480 320">`,
    `<rect width="480" height="320" rx="10" fill="#fffdf6"/>`,
    `<rect x="8" y="8" width="464" height="304" rx="7" fill="none" stroke="#c69f59" stroke-width="1.5" stroke-dasharray="5 4"/>`,
    `<text x="32" y="52" font-family="cursive" font-size="20" fill="#8d8888">a pocket note</text>`,
    ...escaped.map((l, i) => `<text x="32" y="${96 + i * 36}" font-family="cursive" font-size="26" fill="#26201c">${l}</text>`),
    `</svg>`,
  ].join("");
}

export default function MediaStudio({
  initial,
  blobs,
  setBlob,
  onSave,
  onClose,
}: {
  initial: MediaKeepsakeItem[];
  blobs: Record<string, Blob>;
  setBlob: (id: string, blob: Blob | null) => void;
  onSave: (items: MediaKeepsakeItem[]) => void;
  onClose: () => void;
}) {
  const [items, setItems] = useState<MediaKeepsakeItem[]>(initial);
  const [frame, setFrame] = useState<MediaKeepsakeItem["frame"]>("polaroid");
  const [recording, setRecording] = useState(false);
  const [noteText, setNoteText] = useState("");
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const recordTimer = useRef(0);

  const full = items.length >= 5;

  const addPhoto = async (file: File) => {
    if (full) return;
    if (!file.type.startsWith("image/") || file.type === "image/svg+xml") return;
    const blob = await compressPhoto(file);
    if (!blob) return;
    const id = newId();
    setBlob(id, blob);
    setItems((prev) => [...prev, { id, kind: "photo", frame, caption: "", dateLabel: "Dec 2026" }]);
  };

  const addVector = async (file: File) => {
    if (full || file.type !== "image/svg+xml") return;
    const clean = sanitizeSvg(await file.text());
    if (!clean) return;
    setItems((prev) => [...prev, { id: newId(), kind: "vector", frame, caption: "", svgMarkup: clean }]);
  };

  const addAudioFile = (file: File) => {
    if (full) return;
    if (!file.type.startsWith("audio/") || file.size > 1.5 * 1024 * 1024) return;
    const id = newId();
    setBlob(id, file);
    setItems((prev) => [...prev, { id, kind: "audio", frame, caption: "" }]);
  };

  const startRecording = async () => {
    if (full || recording) return;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const rec = new MediaRecorder(stream);
      chunksRef.current = [];
      rec.ondataavailable = (e) => chunksRef.current.push(e.data);
      rec.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunksRef.current, { type: rec.mimeType || "audio/webm" });
        if (blob.size > 0 && blob.size <= 1.5 * 1024 * 1024) {
          const id = newId();
          setBlob(id, blob);
          setItems((prev) => [...prev, { id, kind: "audio", frame, caption: "" }]);
        }
        setRecording(false);
      };
      rec.start();
      recorderRef.current = rec;
      setRecording(true);
      recordTimer.current = window.setTimeout(() => rec.state !== "inactive" && rec.stop(), 45_000);
    } catch {
      setRecording(false);
    }
  };

  const stopRecording = () => {
    window.clearTimeout(recordTimer.current);
    if (recorderRef.current?.state !== "inactive") recorderRef.current?.stop();
  };

  const addPocketNote = () => {
    if (full || !noteText.trim()) return;
    const svg = pocketCardSvg(noteText.trim().slice(0, 150));
    setItems((prev) => [...prev, { id: newId(), kind: "vector", frame: "postcard", caption: "", svgMarkup: svg }]);
    setNoteText("");
  };

  const update = (id: string, patch: Partial<MediaKeepsakeItem>) =>
    setItems((prev) => prev.map((m) => (m.id === id ? { ...m, ...patch } : m)));

  const remove = (id: string) => {
    setItems((prev) => prev.filter((m) => m.id !== id));
    setBlob(id, null);
  };

  return (
    <StudioShell title="photos & keepsakes" onClose={onClose}>
      <p className="text-muted text-sm mb-5">
        Up to five memories — a photo print, a clean vector, a voice memo, or a pocket note.
      </p>

      <div className="flex gap-2 flex-wrap mb-5">
        {FRAMES.map((f) => (
          <button key={f.id} type="button" className={`quiet-pill ${frame === f.id ? "!text-ink !border-ink/40" : ""}`}
            onClick={() => setFrame(f.id)}>
            {f.label}
          </button>
        ))}
      </div>

      <div className="grid sm:grid-cols-2 gap-3 mb-6">
        <label className={`border border-dashed border-ink/30 rounded-xl p-6 text-center cursor-pointer hover:border-ink/60 transition-colors ${full ? "opacity-40 pointer-events-none" : ""}`}>
          <span className="font-hand text-xl">add a photo</span>
          <p className="slip text-faint mt-1">jpg · png · webp · heic*</p>
          <input type="file" accept="image/*" className="hidden"
            onChange={(e) => { const f = e.target.files?.[0]; if (f) void addPhoto(f); e.target.value = ""; }} />
        </label>
        <label className={`border border-dashed border-ink/30 rounded-xl p-6 text-center cursor-pointer hover:border-ink/60 transition-colors ${full ? "opacity-40 pointer-events-none" : ""}`}>
          <span className="font-hand text-xl">add a vector print</span>
          <p className="slip text-faint mt-1">.svg, safely cleaned</p>
          <input type="file" accept=".svg,image/svg+xml" className="hidden"
            onChange={(e) => { const f = e.target.files?.[0]; if (f) void addVector(f); e.target.value = ""; }} />
        </label>
        <div className={`border border-dashed border-ink/30 rounded-xl p-6 text-center ${full ? "opacity-40 pointer-events-none" : ""}`}>
          {recording ? (
            <button type="button" className="quiet-pill !text-berry !border-berry/50" onClick={stopRecording}>
              ● recording… tap to stop (45s max)
            </button>
          ) : (
            <button type="button" className="quiet-pill" onClick={() => void startRecording()}>
              record a voice memo
            </button>
          )}
          <label className="block mt-3 cursor-pointer">
            <span className="slip text-faint underline underline-offset-4">or upload mp3 / m4a / wav ≤ 1.5 MB</span>
            <input type="file" accept="audio/*" className="hidden"
              onChange={(e) => { const f = e.target.files?.[0]; if (f) addAudioFile(f); e.target.value = ""; }} />
          </label>
        </div>
        <div className={`border border-dashed border-ink/30 rounded-xl p-6 ${full ? "opacity-40 pointer-events-none" : ""}`}>
          <textarea
            value={noteText}
            onChange={(e) => setNoteText(e.target.value.slice(0, 150))}
            placeholder="a quick pocket note…"
            className="w-full bg-transparent outline-none font-hand text-xl resize-none h-16"
          />
          <button type="button" className="quiet-pill" onClick={addPocketNote}>tuck the note in</button>
        </div>
      </div>
      <p className="slip text-faint mb-6">*heic prints depend on your browser; jpg always works</p>

      <div className="flex flex-col gap-4">
        {items.map((m) => (
          <div key={m.id} className="flex gap-4 items-start bg-paper rounded-xl p-3" style={{ boxShadow: "var(--shadow-card)" }}>
            <div className="w-20 h-20 rounded overflow-hidden bg-sheet grid place-items-center shrink-0">
              {m.kind === "photo" && blobs[m.id] ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={getBlobUrl(blobs[m.id])} alt="" className="w-full h-full object-cover" />
              ) : m.kind === "vector" ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={`data:image/svg+xml;utf8,${encodeURIComponent(m.svgMarkup ?? "")}`} alt="" className="w-full h-full object-contain p-1" />
              ) : m.kind === "audio" && blobs[m.id] ? (
                <audio controls src={getBlobUrl(blobs[m.id])} className="w-20 scale-75" />
              ) : (
                <span className="font-script text-2xl">♪</span>
              )}
            </div>
            <div className="flex-1 min-w-0">
              <input
                value={m.caption}
                onChange={(e) => update(m.id, { caption: e.target.value.slice(0, 120) })}
                placeholder="a handwritten caption…"
                className="w-full bg-transparent border-b border-ink/20 focus:border-ink/50 outline-none font-hand text-lg py-1"
              />
              <div className="flex gap-2 mt-2 items-center flex-wrap">
                <select
                  value={m.frame}
                  onChange={(e) => update(m.id, { frame: e.target.value as MediaKeepsakeItem["frame"] })}
                  className="bg-transparent slip text-muted border border-ink/20 rounded-full px-2 py-1"
                >
                  {FRAMES.map((f) => <option key={f.id} value={f.id}>{f.label}</option>)}
                </select>
                <input
                  value={m.dateLabel ?? ""}
                  onChange={(e) => update(m.id, { dateLabel: e.target.value.slice(0, 24) })}
                  placeholder="Dec 2026"
                  className="bg-transparent slip text-muted border-b border-ink/20 outline-none w-24 py-1"
                />
                <button type="button" className="quiet-pill" onClick={() => remove(m.id)}>remove</button>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="flex justify-center mt-8">
        <button type="button" className="quiet-pill !text-ink !border-ink/40" onClick={() => { onSave(items); onClose(); }}>
          keep these memories ({items.length})
        </button>
      </div>
    </StudioShell>
  );
}
