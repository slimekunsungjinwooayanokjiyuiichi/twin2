import { NextResponse } from "next/server";
import type { NormalizedTrack } from "@/lib/schemas";

export const runtime = "nodejs";

const APP_NAME = "alittleloveforyou";

async function fetchJson(url: string): Promise<unknown> {
  const res = await fetch(url, {
    signal: AbortSignal.timeout(6500),
    headers: { Accept: "application/json" },
    next: { revalidate: 300 },
  });
  if (!res.ok) throw new Error(`upstream ${res.status}`);
  return res.json();
}

async function searchItunes(q: string): Promise<NormalizedTrack[]> {
  const data = (await fetchJson(
    `https://itunes.apple.com/search?term=${encodeURIComponent(q)}&entity=song&limit=15&media=music`
  )) as { results?: Record<string, unknown>[] };
  return (data.results ?? [])
    .filter((r) => typeof r.previewUrl === "string")
    .map((r) => ({
      source: "itunes" as const,
      id: String(r.trackId ?? r.collectionId ?? r.trackName),
      title: String(r.trackName ?? "untitled"),
      artist: String(r.artistName ?? "unknown"),
      album: r.collectionName ? String(r.collectionName) : undefined,
      coverUrl: typeof r.artworkUrl100 === "string" ? r.artworkUrl100.replace("100x100", "300x300") : undefined,
      audioUrl: String(r.previewUrl),
      durationSec: 30,
      externalUrl: typeof r.trackViewUrl === "string" ? r.trackViewUrl : undefined,
    }));
}

async function searchDeezer(q: string): Promise<NormalizedTrack[]> {
  const data = (await fetchJson(`https://api.deezer.com/search?q=${encodeURIComponent(q)}&limit=15`)) as {
    data?: Record<string, any>[];
  };
  return (data.data ?? [])
    .filter((r) => typeof r.preview === "string" && r.preview)
    .map((r) => ({
      source: "deezer" as const,
      id: String(r.id),
      title: String(r.title ?? "untitled"),
      artist: String(r.artist?.name ?? "unknown"),
      album: r.album?.title ? String(r.album.title) : undefined,
      coverUrl: r.album?.cover_medium ? String(r.album.cover_medium) : undefined,
      audioUrl: String(r.preview),
      durationSec: 30,
      externalUrl: typeof r.link === "string" ? r.link : undefined,
    }));
}

async function searchAudius(q: string): Promise<NormalizedTrack[]> {
  const data = (await fetchJson(
    `https://discoveryprovider.audius.co/v1/tracks/search?query=${encodeURIComponent(q)}&app_name=${APP_NAME}`
  )) as { data?: Record<string, any>[] };
  return (data.data ?? []).slice(0, 15).map((r) => ({
    source: "audius" as const,
    id: String(r.id),
    title: String(r.title ?? "untitled"),
    artist: String(r.user?.name ?? "unknown"),
    coverUrl: r.artwork?.["480x480"] ? String(r.artwork["480x480"]) : undefined,
    audioUrl: `https://discoveryprovider.audius.co/v1/tracks/${r.id}/stream?app_name=${APP_NAME}`,
    durationSec: typeof r.duration === "number" ? r.duration : undefined,
    externalUrl: typeof r.permalink === "string" ? `https://audius.co${r.permalink}` : undefined,
  }));
}

export async function GET(req: Request) {
  const url = new URL(req.url);
  const q = (url.searchParams.get("q") ?? "").trim().slice(0, 80);
  const source = url.searchParams.get("source") ?? "itunes";
  if (q.length < 2) return NextResponse.json({ results: [] });

  try {
    let results: NormalizedTrack[];
    if (source === "audius") results = await searchAudius(q);
    else if (source === "deezer") results = await searchDeezer(q);
    else {
      try {
        results = await searchItunes(q);
      } catch {
        results = await searchDeezer(q);
      }
    }
    return NextResponse.json(
      { results },
      { headers: { "Cache-Control": "public, max-age=300, s-maxage=300" } }
    );
  } catch {
    return NextResponse.json({ results: [], error: "music search is resting — try again shortly" });
  }
}
