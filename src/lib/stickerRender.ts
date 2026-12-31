"use client";

import type { StickerItem } from "@/lib/schemas";
import { getBlobUrl } from "@/lib/blobUrl";

export const STICKER_INKS = [
  "#26201c",
  "#a8443f",
  "#c69f59",
  "#556b52",
  "#7fa8c9",
  "#7d4a66",
  "#e8b4b8",
  "#b06a3b",
];
export const STICKER_NIBS = [2.5, 5, 9];

export function strokesToDieCutSvg(strokes: [number, number, number[]][]): string {
  const paths = strokes
    .map(([colorIdx, widthIdx, pts]) => {
      if (pts.length < 2) return null;
      let d = `M ${pts[0].toFixed(1)} ${pts[1].toFixed(1)}`;
      for (let i = 2; i < pts.length; i += 2) {
        d += ` L ${pts[i].toFixed(1)} ${pts[i + 1].toFixed(1)}`;
      }
      if (pts.length === 2) d += ` l 0.1 0.1`;
      return {
        d,
        color: STICKER_INKS[colorIdx] ?? STICKER_INKS[0],
        width: STICKER_NIBS[widthIdx] ?? STICKER_NIBS[1],
      };
    })
    .filter((p): p is { d: string; color: string; width: number } => p !== null);

  const backing = paths
    .map(
      (p) =>
        `<path d="${p.d}" fill="none" stroke="#fffdf8" stroke-width="${p.width + 16}" stroke-linecap="round" stroke-linejoin="round"/>`
    )
    .join("");
  const ink = paths
    .map(
      (p) =>
        `<path d="${p.d}" fill="none" stroke="${p.color}" stroke-width="${p.width}" stroke-linecap="round" stroke-linejoin="round"/>`
    )
    .join("");

  return `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512"><g>${backing}${ink}</g></svg>`;
}

export function stickerImageSrc(s: StickerItem, blob?: Blob | null): string {
  if (s.svgMarkup) {
    return `data:image/svg+xml;utf8,${encodeURIComponent(s.svgMarkup)}`;
  }
  if (s.source === "drawn" && s.strokes && s.strokes.length > 0) {
    return `data:image/svg+xml;utf8,${encodeURIComponent(strokesToDieCutSvg(s.strokes))}`;
  }
  if (s.signedUrl) return s.signedUrl;
  if (blob) return getBlobUrl(blob);
  return "";
}
