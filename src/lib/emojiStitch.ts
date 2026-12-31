"use client";

import type { StitchItem } from "@/lib/schemas";

export const FLOSS: { name: string; hex: string }[] = [
  { name: "Rosewood Red", hex: "#a8443f" },
  { name: "Marigold Gold", hex: "#d9a441" },
  { name: "Winter Pine", hex: "#556b52" },
  { name: "Sage Leaf", hex: "#9caf88" },
  { name: "Sky Blue", hex: "#7fa8c9" },
  { name: "Plum Berry", hex: "#7d4a66" },
  { name: "Midnight Ink", hex: "#1e2438" },
  { name: "Cream Snow", hex: "#f5efe2" },
  { name: "Blush Pink", hex: "#e8b4b8" },
  { name: "Copper", hex: "#b06a3b" },
  { name: "Lavender", hex: "#9a86b8" },
  { name: "Charcoal", hex: "#3a3a3a" },
];

function hexToRgb(hex: string): [number, number, number] {
  return [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
}

const FLOSS_RGB = FLOSS.map((f) => hexToRgb(f.hex));

function nearestFloss(r: number, g: number, b: number): string {
  let best = 0;
  let bestDist = Infinity;
  for (let i = 0; i < FLOSS_RGB.length; i++) {
    const [fr, fg, fb] = FLOSS_RGB[i];
    const dR = r - fr, dG = g - fg, dB = b - fb;
    const dist = 2 * dR * dR + 4 * dG * dG + 3 * dB * dB;
    if (dist < bestDist) {
      bestDist = dist;
      best = i;
    }
  }
  return FLOSS[best].hex;
}

export function emojiToStitches(emoji: string, exactColors: boolean): StitchItem["cells"] {
  const canvas = document.createElement("canvas");
  canvas.width = 16;
  canvas.height = 16;
  const c = canvas.getContext("2d", { willReadFrequently: true });
  if (!c) return [];
  c.clearRect(0, 0, 16, 16);
  c.font = '13px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.fillText(emoji, 8, 8.5);
  const img = c.getImageData(0, 0, 16, 16).data;
  const cells: StitchItem["cells"] = [];
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      const i = (y * 16 + x) * 4;
      const a = img[i + 3];
      if (a < 70) continue;
      const r = img[i], g = img[i + 1], b = img[i + 2];
      const hex = exactColors
        ? `#${[r, g, b].map((v) => v.toString(16).padStart(2, "0")).join("")}`
        : nearestFloss(r, g, b);
      cells.push([x, y, hex]);
    }
  }
  return cells;
}

const MOTIF_KEY: Record<string, string> = {
  r: "#a8443f", g: "#d9a441", p: "#556b52", s: "#9caf88", b: "#7fa8c9",
  m: "#7d4a66", i: "#1e2438", c: "#f5efe2", k: "#e8b4b8", o: "#b06a3b",
  l: "#9a86b8", h: "#3a3a3a",
};

const MOTIF_ROWS: Record<string, string[]> = {
  Rose: [
    "...rrr...",
    "..rrkrr..",
    "..rrrrr..",
    "...rrr...",
    "....p....",
    "....p.s..",
    "....pss..",
    "....ps...",
    "....p....",
    "....p....",
  ],
  Tulip: [
    "..k.k.k..",
    "..kkkkk..",
    "..kkkkk..",
    "...kkk...",
    "....p....",
    "..s.p....",
    "...sp....",
    "....p.s..",
    "....ps...",
    "....p....",
  ],
  Daisy: [
    "...ccc...",
    "..ccgcc..",
    "..cgggc..",
    "..ccgcc..",
    "...ccc...",
    "....p....",
    "....p.s..",
    "....pss..",
    "....p....",
    "....p....",
  ],
  Sunflower: [
    "..ggggg..",
    ".ggooogg.",
    ".goiiog.",
    ".goiiog.",
    ".ggooogg.",
    "..ggggg..",
    "....p....",
    "..s.p.s..",
    "...sps...",
    "....p....",
  ],
  "Cherry Blossom": [
    "..k...k..",
    ".kkk.kkk.",
    "..kckck..",
    "...kkk...",
    "..kckck..",
    ".kkk.kkk.",
    "..k...k..",
    "....o....",
    "....o....",
  ],
  "Lavender Sprig": [
    "....l....",
    "...l.l...",
    "....l....",
    "...l.l...",
    "....l....",
    "...l.l...",
    "....p....",
    "....p....",
    "....p....",
    "....p....",
  ],
  "Pine & Berry Wreath": [
    "..ppppp..",
    ".p.....p.",
    "p..r.r..p",
    "p.......p",
    "p.r...r.p",
    ".p.....p.",
    "..ppppp..",
    "...k.k...",
  ],
  "Four-Leaf Clover": [
    "..ss.ss..",
    ".sssssss.",
    ".sssssss.",
    "..sssss..",
    ".sssssss.",
    ".sssssss.",
    "..ss.ss..",
    "....p....",
    "....p....",
  ],
  Heart: [
    ".rr...rr.",
    "rrrr.rrrr",
    "rrrrrrrrr",
    "rrrrrrrrr",
    ".rrrrrrr.",
    "..rrrrr..",
    "...rrr...",
    "....r....",
  ],
  "Sparkle Star": [
    "....g....",
    "....g....",
    "...ggg...",
    "ggggggggg",
    "...ggg...",
    "....g....",
    "....g....",
    "..g...g..",
  ],
  "Crescent Moon": [
    "...ggg...",
    "..gg.....",
    ".gg......",
    ".gg......",
    ".gg......",
    ".gg......",
    "..gg.....",
    "...ggg...",
  ],
  "Warm Teacup": [
    "..c.c.c..",
    ".........",
    ".ooooooo.",
    ".ooooooo.",
    ".ooooooo..",
    ".ooooooo.o",
    "..ooooo..o",
    "...ooo....",
    "..ggggg..",
  ],
};

export const MOTIF_NAMES = Object.keys(MOTIF_ROWS);

export function motifCells(name: string): StitchItem["cells"] {
  const rows = MOTIF_ROWS[name];
  if (!rows) return [];
  const cells: StitchItem["cells"] = [];
  const height = rows.length;
  const offsetY = Math.floor((16 - height) / 2);
  for (let ry = 0; ry < height; ry++) {
    const row = rows[ry];
    const offsetX = Math.floor((16 - row.length) / 2);
    for (let rx = 0; rx < row.length; rx++) {
      const ch = row[rx];
      const hex = MOTIF_KEY[ch];
      if (!hex) continue;
      cells.push([offsetX + rx, offsetY + ry, hex]);
    }
  }
  return cells;
}

export const EMOJI_GROUPS: { label: string; emojis: string[] }[] = [
  { label: "Flowers & Nature", emojis: ["🌸", "🌺", "🌻", "🌷", "🌹", "💐", "🌼", "🪷", "🌿"] },
  { label: "Celebration & NYE", emojis: ["🥂", "✨", "🎇", "🎆", "🕯️", "🎉", "🎊", "🎀"] },
  { label: "Warmth & Love", emojis: ["❤️", "🩷", "🫶", "☕", "🧶", "🐾", "🌙", "⭐"] },
];

export function renderStitchCanvas(
  canvas: HTMLCanvasElement,
  cells: StitchItem["cells"],
  opts: { cellPx?: number; cloth?: boolean } = {}
) {
  const cellPx = opts.cellPx ?? 20;
  const size = 16 * cellPx;
  canvas.width = size;
  canvas.height = size;
  const c = canvas.getContext("2d");
  if (!c) return;

  if (opts.cloth !== false) {
    c.fillStyle = "#f7f4ef";
    c.fillRect(0, 0, size, size);
    c.strokeStyle = "rgba(13,13,13,0.06)";
    c.lineWidth = 1;
    for (let i = 0; i <= 16; i++) {
      c.beginPath();
      c.moveTo(i * cellPx + 0.5, 0);
      c.lineTo(i * cellPx + 0.5, size);
      c.stroke();
      c.beginPath();
      c.moveTo(0, i * cellPx + 0.5);
      c.lineTo(size, i * cellPx + 0.5);
      c.stroke();
    }
    c.fillStyle = "rgba(120,100,80,0.05)";
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        if ((x * 7 + y * 13) % 5 === 0) c.fillRect(x * cellPx + 2, y * cellPx + 2, 2, 2);
      }
    }
  } else {
    c.clearRect(0, 0, size, size);
  }

  const inset = Math.max(2, cellPx * 0.18);
  const thread = Math.max(2, cellPx * 0.16);
  for (const [x, y, hex] of cells) {
    const cx = x * cellPx + cellPx / 2;
    const cy = y * cellPx + cellPx / 2;
    const rot = (((x * 31 + y * 17) % 5) - 2) * (Math.PI / 180);
    c.save();
    c.translate(cx, cy);
    c.rotate(rot);
    c.lineCap = "round";
    const half = cellPx / 2 - inset;
    c.strokeStyle = "rgba(0,0,0,0.22)";
    c.lineWidth = thread;
    c.beginPath();
    c.moveTo(-half + 1, -half + 1);
    c.lineTo(half + 1, half + 1);
    c.moveTo(half + 1, -half + 1);
    c.lineTo(-half + 1, half + 1);
    c.stroke();
    c.strokeStyle = hex;
    c.beginPath();
    c.moveTo(-half, -half);
    c.lineTo(half, half);
    c.stroke();
    c.beginPath();
    c.moveTo(half, -half);
    c.lineTo(-half, half);
    c.stroke();
    c.strokeStyle = "rgba(255,255,255,0.28)";
    c.lineWidth = Math.max(1, thread * 0.35);
    c.beginPath();
    c.moveTo(-half, -half);
    c.lineTo(half, half);
    c.stroke();
    c.restore();
  }
}
