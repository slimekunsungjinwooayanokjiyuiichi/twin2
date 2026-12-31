import { NextResponse } from "next/server";

export const runtime = "nodejs";

const FILTER_PREFIXES: Record<string, string | undefined> = {
  all: undefined,
  emoji3d: "fluent-emoji",
  handdrawn: "openmoji",
  cozy: "noto,twemoji,ph,lucide,game-icons",
  nye: "fluent-emoji,openmoji,twemoji,noto",
};

export async function GET(req: Request) {
  const url = new URL(req.url);
  const q = (url.searchParams.get("q") ?? "").trim().slice(0, 60);
  const filter = url.searchParams.get("filter") ?? "all";
  const provider = url.searchParams.get("provider") ?? "iconify";
  if (q.length < 1) return NextResponse.json({ icons: [], stickers: [] });

  if (provider === "giphy") {
    const key = process.env.GIPHY_API_KEY;
    if (!key) return NextResponse.json({ error: "giphy is not configured" }, { status: 404 });
    try {
      const res = await fetch(
        `https://api.giphy.com/v1/stickers/search?api_key=${key}&q=${encodeURIComponent(q)}&limit=24&rating=g`,
        { signal: AbortSignal.timeout(6500) }
      );
      const data = (await res.json()) as { data?: Record<string, any>[] };
      const stickers = (data.data ?? []).map((g) => ({
        id: String(g.id),
        title: String(g.title ?? ""),
        url: String(g.images?.fixed_width?.url ?? g.images?.original?.url ?? ""),
        previewUrl: String(g.images?.fixed_width_small?.url ?? g.images?.fixed_width?.url ?? ""),
      }));
      return NextResponse.json({ icons: [], stickers });
    } catch {
      return NextResponse.json({ icons: [], stickers: [], error: "giphy is resting" });
    }
  }

  if (provider === "klipy") {
    const key = process.env.KLIPY_API_KEY;
    if (!key) return NextResponse.json({ error: "klipy is not configured" }, { status: 404 });
    try {
      const res = await fetch(
        `https://api.klipy.com/api/v1/${key}/gifs/search?q=${encodeURIComponent(q)}&searchfilter=sticker&per_page=24`,
        { signal: AbortSignal.timeout(6500) }
      );
      const data = (await res.json()) as Record<string, any>;
      const items: Record<string, any>[] = data?.data?.data ?? data?.data ?? [];
      const stickers = items.map((g) => ({
        id: String(g.id ?? g.slug ?? ""),
        title: String(g.title ?? ""),
        url: String(g.media_formats?.gif?.url ?? g.url ?? ""),
        previewUrl: String(g.media_formats?.tinygif?.url ?? g.media_formats?.gif?.url ?? g.url ?? ""),
      }));
      return NextResponse.json({ icons: [], stickers });
    } catch {
      return NextResponse.json({ icons: [], stickers: [], error: "klipy is resting" });
    }
  }

  const prefixes = FILTER_PREFIXES[filter];
  const searchUrl =
    `https://api.iconify.design/search?query=${encodeURIComponent(q)}&limit=48` +
    (prefixes ? `&prefixes=${prefixes}` : "");
  try {
    const res = await fetch(searchUrl, {
      signal: AbortSignal.timeout(6500),
      next: { revalidate: 300 },
    });
    if (!res.ok) throw new Error(`iconify ${res.status}`);
    const data = (await res.json()) as { icons?: string[] };
    return NextResponse.json(
      { icons: data.icons ?? [], stickers: [] },
      { headers: { "Cache-Control": "public, max-age=300, s-maxage=300" } }
    );
  } catch {
    return NextResponse.json({ icons: [], stickers: [], error: "sticker search is resting" });
  }
}
