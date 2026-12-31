"use client";

const cache = new WeakMap<Blob, string>();

export function getBlobUrl(blob: Blob | undefined | null): string {
  if (!blob) return "";
  let url = cache.get(blob);
  if (!url) {
    url = URL.createObjectURL(blob);
    cache.set(blob, url);
  }
  return url;
}
