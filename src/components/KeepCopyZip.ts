"use client";

import type { BoxPayload, UnlockResult } from "@/lib/schemas";
import { renderStitchCanvas } from "@/lib/emojiStitch";
import { MUSIC_BOX_ROWS } from "@/lib/audioSynth";

function esc(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function letterHtml(payload: BoxPayload, toName: string, fromName: string): string | null {
  if (!payload.letter) return null;
  const l = payload.letter;
  return `<!doctype html>
<html><head><meta charset="utf-8"><title>a letter for ${esc(toName)}</title>
<style>
  body { background:#f5efe6; display:grid; place-items:center; min-height:100vh; margin:0; font-family:Georgia,serif; }
  .sheet { background:#fffdf6; max-width:640px; width:92%; padding:56px 60px; box-shadow:0 18px 40px -30px #503c46b3;
    background-image:repeating-linear-gradient(transparent, transparent 31px, rgba(13,13,13,0.07) 31px, rgba(13,13,13,0.07) 32px); }
  .hand { font-family:"Segoe Script","Comic Sans MS",cursive; font-size:22px; line-height:32px; color:${l.ink}; white-space:pre-wrap; }
  .slip { font-family:"Courier New",monospace; font-size:11px; letter-spacing:.16em; text-transform:uppercase; color:#8d8888; }
</style></head>
<body><div class="sheet">
  <p class="slip">to ${esc(toName)}${fromName ? ` · from ${esc(fromName)}` : ""}${l.postmark ? " · dec 31 · 2026 → 2027" : ""}</p>
  <div class="hand">${esc(l.text)}</div>
</div></body></html>`;
}

function dedicationHtml(payload: BoxPayload): string | null {
  if (!payload.tune) return null;
  const t = payload.tune;
  const grid =
    t.mode === "musicbox" && t.notes
      ? `<table style="border-collapse:collapse;margin-top:16px">${MUSIC_BOX_ROWS.map(
          (r, row) =>
            `<tr><td style="font-family:monospace;padding:2px 8px;color:#8d8888">${r}</td>${Array.from({ length: 16 })
              .map((_, col) => {
                const on = t.notes!.some((n) => n.col === col && n.row === row);
                return `<td style="width:18px;height:18px;border-radius:${on ? "999px" : "3px"};background:${on ? "#c98fa2" : "#eee7db"}"></td>`;
              })
              .join("")}</tr>`
        ).join("")}</table>`
      : "";
  return `<!doctype html>
<html><head><meta charset="utf-8"><title>a cassette for you</title>
<style>body{background:#f5efe6;display:grid;place-items:center;min-height:100vh;margin:0;font-family:Georgia,serif}
.card{background:#fffdf6;max-width:560px;width:92%;padding:48px;box-shadow:0 18px 40px -30px #503c46b3}
.hand{font-family:"Segoe Script","Comic Sans MS",cursive;font-size:24px;color:#26201c}
.slip{font-family:"Courier New",monospace;font-size:11px;letter-spacing:.16em;text-transform:uppercase;color:#8d8888}</style>
</head><body><div class="card">
<p class="slip">side a · pressed with care</p>
${t.song ? `<p class="hand">${esc(t.song.title)} — ${esc(t.song.artist)}</p>${t.song.externalUrl ? `<p><a href="${esc(t.song.externalUrl)}">open the full song</a></p>` : ""}` : `<p class="hand">a handmade music-box tune</p>${grid}`}
${t.dedication ? `<p class="hand">“${esc(t.dedication)}”</p>` : ""}
</div></body></html>`;
}

function svgToPng(svgMarkup: string, size = 512): Promise<Blob | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = size;
      canvas.height = size;
      const c = canvas.getContext("2d")!;
      c.drawImage(img, 0, 0, size, size);
      canvas.toBlob((b) => resolve(b), "image/png");
    };
    img.onerror = () => resolve(null);
    img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgMarkup)}`;
  });
}

function keychainPng(payload: BoxPayload): Promise<Blob | null> {
  if (!payload.keychain) return Promise.resolve(null);
  const k = payload.keychain;
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 640;
  const c = canvas.getContext("2d")!;
  c.fillStyle = "#f5efe6";
  c.fillRect(0, 0, 512, 640);
  c.strokeStyle = "#9a938a";
  c.lineWidth = 5;
  c.beginPath();
  c.arc(256, 60, 20, 0, Math.PI * 2);
  c.stroke();
  for (let i = 0; i < 9; i++) {
    const x = 110 + i * 36;
    const y = 110 + Math.abs(4 - i) * 8;
    const grad = c.createRadialGradient(x - 3, y - 3, 1, x, y, 10);
    grad.addColorStop(0, "#ffffff");
    grad.addColorStop(1, "#8f887e");
    c.fillStyle = grad;
    c.beginPath();
    c.arc(x, y, 9, 0, Math.PI * 2);
    c.fill();
  }
  const grad = c.createRadialGradient(210, 320, 20, 256, 400, 240);
  grad.addColorStop(0, "#ffffffcc");
  grad.addColorStop(0.5, k.charmTint);
  grad.addColorStop(1, k.charmTint);
  c.fillStyle = grad;
  c.beginPath();
  c.ellipse(256, 400, 150, 200, 0, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = "#b9b0a2";
  c.beginPath();
  c.arc(256, 400, 80, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = "#8a6d3b";
  c.font = "bold 34px 'Courier New', monospace";
  c.textAlign = "center";
  c.textBaseline = "middle";
  if (k.engraving.mode === "text") {
    c.fillText(k.engraving.text ?? "2027", 256, 400);
  } else {
    c.strokeStyle = "#c69f59";
    c.lineWidth = 5;
    c.lineCap = "round";
    for (const d of k.engraving.paths ?? []) {
      const p = new Path2D(d);
      c.save();
      c.translate(184, 354);
      c.scale(0.255, 0.255);
      c.stroke(p);
      c.restore();
    }
  }
  return new Promise((r) => canvas.toBlob(r, "image/png"));
}

export async function buildKeepsakeZip(result: UnlockResult, slug: string): Promise<Blob> {
  const JSZip = (await import("jszip")).default;
  const zip = new JSZip();
  const { payload, toName, fromName } = result;

  const letter = letterHtml(payload, toName, fromName);
  if (letter) zip.file("letter.html", letter);

  for (let i = 0; i < payload.stickers.length; i++) {
    const s = payload.stickers[i];
    if (s.svgMarkup) {
      const png = await svgToPng(s.svgMarkup);
      if (png) zip.file(`stickers/sticker-${i + 1}.png`, png);
    } else if (s.signedUrl) {
      try {
        const res = await fetch(s.signedUrl);
        if (res.ok) zip.file(`stickers/sticker-${i + 1}`, await res.blob());
      } catch { /* offline copy skips unreachable media */ }
    } else if (s.strokes) {
      const canvas = document.createElement("canvas");
      canvas.width = 512;
      canvas.height = 512;
      const c = canvas.getContext("2d")!;
      const colors = ["#26201c", "#a8443f", "#c69f59", "#556b52", "#7fa8c9", "#7d4a66", "#e8b4b8", "#b06a3b"];
      const nibs = [2.5, 5, 9];
      c.lineCap = "round";
      c.lineJoin = "round";
      for (const pass of [0, 1]) {
        for (const [ci, wi, pts] of s.strokes) {
          c.strokeStyle = pass === 0 ? "#fffdf8" : colors[ci];
          c.lineWidth = nibs[wi] + (pass === 0 ? 14 : 0);
          c.beginPath();
          for (let j = 0; j < pts.length; j += 2) {
            if (j === 0) c.moveTo(pts[j], pts[j + 1]);
            else c.lineTo(pts[j], pts[j + 1]);
          }
          c.stroke();
        }
      }
      const png = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/png"));
      if (png) zip.file(`stickers/sticker-${i + 1}.png`, png);
    }
  }

  if (payload.stitch) {
    const canvas = document.createElement("canvas");
    renderStitchCanvas(canvas, payload.stitch.cells, { cellPx: 40 });
    const png = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/png"));
    if (png) zip.file("cross-stitch.png", png);
  }

  const charm = await keychainPng(payload);
  if (charm) zip.file("keychain.png", charm);

  const dedication = dedicationHtml(payload);
  if (dedication) zip.file("soundtrack-card.html", dedication);

  for (let i = 0; i < payload.media.length; i++) {
    const m = payload.media[i];
    if (m.svgMarkup) {
      zip.file(`keepsakes/keepsake-${i + 1}.svg`, m.svgMarkup);
    } else if (m.signedUrl) {
      try {
        const res = await fetch(m.signedUrl);
        if (res.ok) {
          const blob = await res.blob();
          const ext = blob.type.split("/")[1]?.split(";")[0] ?? "bin";
          zip.file(`keepsakes/keepsake-${i + 1}.${ext}`, blob);
        }
      } catch { /* offline copy skips unreachable media */ }
    }
    if (m.caption) zip.file(`keepsakes/keepsake-${i + 1}-caption.txt`, m.caption + (m.dateLabel ? `\n${m.dateLabel}` : ""));
  }

  zip.file(
    "read-me.txt",
    `a little love for ${toName}${fromName ? `, from ${fromName}` : ""}.\npacked on new year's eve, kept here for you.\nopen letter.html and soundtrack-card.html in any browser.\n`
  );

  return zip.generateAsync({ type: "blob" });
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
}
