"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import Parcel3D, { PAPER_STOCKS, TAPE_STYLES, WAX_SEALS, type PaperStyle, type TapeStyle, type WaxSeal } from "@/components/Parcel3D";
import { draftItemCount, type BoxDraft, type LockMode, type LifecycleMode } from "@/lib/schemas";
import { loadDraft, saveDraft, clearDraft } from "@/lib/draftStore";

const TIMEZONES = [
  "America/New_York",
  "Europe/London",
  "Europe/Berlin",
  "Asia/Kolkata",
  "Asia/Tokyo",
  "Australia/Sydney",
];

function localZone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || TIMEZONES[0];
  } catch {
    return TIMEZONES[0];
  }
}

function upcomingNewYear(): number {
  const now = new Date();
  return now.getFullYear() + 1;
}

function midnightInZone(zone: string, year = upcomingNewYear()): string {
  const fmt = new Intl.DateTimeFormat("en-US", {
    timeZone: zone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
  const base = Date.UTC(year, 0, 1, 0, 0, 0);
  // Step in 15-minute increments so half-hour & 45-min zones (e.g. Asia/Kolkata +05:30) resolve accurately
  for (let offsetMin = -14 * 60; offsetMin <= 14 * 60; offsetMin += 15) {
    const candidate = base + offsetMin * 60 * 1000;
    const parts = Object.fromEntries(fmt.formatToParts(new Date(candidate)).map((p) => [p.type, p.value]));
    if (
      parts.year === String(year) &&
      parts.month === "01" &&
      parts.day === "01" &&
      (parts.hour === "00" || parts.hour === "24") &&
      parts.minute === "00"
    ) {
      return new Date(candidate).toISOString();
    }
  }
  return new Date(base).toISOString();
}

export default function SealPage() {
  const router = useRouter();
  const [draft, setDraft] = useState<BoxDraft | null>(null);
  const [blobs, setBlobs] = useState<Record<string, Blob>>({});
  const [lockMode, setLockMode] = useState<LockMode>("passkey");
  const [passkey, setPasskey] = useState("");
  const [hint, setHint] = useState("");
  const [lifecycle, setLifecycle] = useState<LifecycleMode>("keepsake");
  const [zone, setZone] = useState(TIMEZONES[0]);
  const [allowEarly, setAllowEarly] = useState(false);
  const [sealing, setSealing] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    setZone(localZone());
    void loadDraft().then((d) => {
      if (d) {
        setDraft(d.draft);
        setBlobs(d.mediaBlobs);
      } else {
        setDraft(null);
      }
    });
  }, []);

  if (draft === null) {
    return (
      <main className="min-h-dvh grid place-items-center px-6">
        <div className="text-center pk-in">
          <p className="font-script text-4xl mb-4">nothing on the bench yet</p>
          <button type="button" className="quiet-pill" onClick={() => router.push("/make")}>
            ❀ start a box
          </button>
        </div>
      </main>
    );
  }

  const count = draftItemCount(draft);
  const updateSeal = (patch: Partial<BoxDraft["seal"]>) => {
    const next = { ...draft, seal: { ...draft.seal, ...patch } };
    setDraft(next);
    void saveDraft(next, blobs);
  };

  const sealAndBake = async () => {
    if (sealing || count < 1) return;
    if (!draft.toName.trim()) {
      setError("who is this box for? add their name on the workbench.");
      return;
    }
    if (lockMode === "passkey" && passkey.trim().length < 2) {
      setError("choose a secret passkey (at least 2 characters).");
      return;
    }
    setError("");
    setSealing(true);
    try {
      const unlockAt = lifecycle === "midnight" ? midnightInZone(zone) : undefined;
      const meta = {
        toName: draft.toName.trim(),
        fromName: draft.fromName.trim(),
        occasion: draft.occasion,
        paperStyle: draft.seal.paper,
        tapeStyle: draft.seal.tape,
        waxSeal: draft.seal.wax,
        lockMode,
        passkey: lockMode === "passkey" ? passkey.trim() : undefined,
        passkeyHint: hint.trim(),
        lifecycleMode: lifecycle,
        unlockAt,
        allowEarlyWithKey: allowEarly,
        payload: {
          letter: draft.letter,
          stickers: draft.stickers.map(({ signedUrl: _s, storagePath: _p, ...rest }) => rest),
          stitch: draft.stitch,
          tune: draft.tune,
          keychain: draft.keychain,
          media: draft.media.map(({ signedUrl: _s, storagePath: _p, ...rest }) => rest),
        },
      };
      const form = new FormData();
      form.set("meta", JSON.stringify(meta));
      for (const m of draft.media) {
        if (m.kind !== "vector" && blobs[m.id]) form.append(`media:${m.id}`, blobs[m.id], `${m.id}.bin`);
      }
      for (const s of draft.stickers) {
        if (s.source === "upload" && !s.svgMarkup && blobs[s.id]) form.append(`sticker:${s.id}`, blobs[s.id], `${s.id}.png`);
      }
      const res = await fetch("/api/boxes", { method: "POST", body: form });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "the box could not be sealed");

      window.localStorage.setItem(
        `allfy-sent-${data.slug}`,
        JSON.stringify({
          receiptNo: data.receiptNo,
          creatorToken: data.creatorToken,
          toName: meta.toName,
          fromName: meta.fromName,
          itemCount: count,
          lockMode,
          passkey: lockMode === "passkey" ? passkey.trim() : "",
          hint: meta.passkeyHint,
          lifecycleMode: lifecycle,
          contents: {
            letter: !!draft.letter,
            stickers: draft.stickers.length,
            stitch: !!draft.stitch,
            tune: !!draft.tune,
            keychain: !!draft.keychain,
            media: draft.media.length,
          },
        })
      );
      await clearDraft();
      await new Promise((r) => setTimeout(r, 1400));
      router.push(`/sent/${data.slug}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "something went wrong — try again");
      setSealing(false);
    }
  };

  const zones = [zone, ...TIMEZONES.filter((z) => z !== zone)];

  return (
    <main className="min-h-dvh px-6 py-14 max-w-6xl mx-auto pk-in">
      <h1 className="font-script text-5xl mb-2">dress the parcel</h1>
      <p className="text-muted text-sm mb-8">
        {count} {count === 1 ? "keepsake" : "keepsakes"} inside for {draft.toName || "…"} — pick the paper, the tape, and who holds the key.
      </p>

      <div className="grid lg:grid-cols-2 gap-10 items-start">
        <div className="grid place-items-center lg:sticky lg:top-10">
          <Parcel3D
            toName={draft.toName || "you"}
            fromName={draft.fromName}
            paper={draft.seal.paper}
            tape={draft.seal.tape}
            wax={draft.seal.wax}
          />
        </div>

        <div className="flex flex-col gap-7">
          <section>
            <p className="slip text-muted mb-2">wrapping paper</p>
            <div className="flex gap-2 flex-wrap">
              {(Object.keys(PAPER_STOCKS) as PaperStyle[]).map((p) => (
                <button key={p} type="button"
                  className={`quiet-pill ${draft.seal.paper === p ? "!text-ink !border-ink/40" : ""}`}
                  onClick={() => updateSeal({ paper: p })}>
                  <span className="inline-block w-2.5 h-2.5 rounded-full mr-1.5 align-middle" style={{ background: PAPER_STOCKS[p].base }} />
                  {PAPER_STOCKS[p].label}
                </button>
              ))}
            </div>
          </section>

          <section>
            <p className="slip text-muted mb-2">tape</p>
            <div className="flex gap-2 flex-wrap">
              {(Object.keys(TAPE_STYLES) as TapeStyle[]).map((t) => (
                <button key={t} type="button"
                  className={`quiet-pill ${draft.seal.tape === t ? "!text-ink !border-ink/40" : ""}`}
                  onClick={() => updateSeal({ tape: t })}>
                  {TAPE_STYLES[t].label}
                </button>
              ))}
            </div>
          </section>

          <section>
            <p className="slip text-muted mb-2">wax seal</p>
            <div className="flex gap-2 flex-wrap">
              {WAX_SEALS.map((w: WaxSeal) => (
                <button key={w} type="button"
                  className={`quiet-pill ${draft.seal.wax === w ? "!text-ink !border-ink/40" : ""}`}
                  onClick={() => updateSeal({ wax: w })}>
                  {w}
                </button>
              ))}
            </div>
          </section>

          <section>
            <p className="slip text-muted mb-2">the lock</p>
            <div className="flex gap-2 flex-wrap mb-3">
              {([
                ["passkey", "secret passkey"],
                ["name_match", "their name opens it"],
                ["none", "link only"],
              ] as [LockMode, string][]).map(([m, label]) => (
                <button key={m} type="button" className={`quiet-pill ${lockMode === m ? "!text-ink !border-ink/40" : ""}`}
                  onClick={() => setLockMode(m)}>
                  {label}{m === "passkey" ? " · recommended" : ""}
                </button>
              ))}
            </div>
            {lockMode === "passkey" && (
              <div className="flex gap-4 flex-wrap">
                <input
                  value={passkey}
                  onChange={(e) => setPasskey(e.target.value.slice(0, 64))}
                  placeholder="the secret key…"
                  className="bg-transparent border-b border-ink/25 focus:border-ink/60 outline-none py-1.5 font-slip tracking-widest w-48"
                />
                <input
                  value={hint}
                  onChange={(e) => setHint(e.target.value.slice(0, 120))}
                  placeholder="a gentle hint… “our favorite chai spot”"
                  className="bg-transparent border-b border-ink/25 focus:border-ink/60 outline-none py-1.5 font-hand text-lg flex-1 min-w-52"
                />
              </div>
            )}
            {lockMode === "name_match" && (
              <p className="text-muted text-sm">
                they&apos;ll type their own name ({draft.toName || "…"}) to open it — capitals and extra spaces won&apos;t lock them out.
              </p>
            )}
          </section>

          <section>
            <p className="slip text-muted mb-2">how long it stays</p>
            <div className="flex flex-col gap-2">
              {([
                ["keepsake", "Keepsake Box", "saved & re-openable — safe for mom & bestie"],
                ["ephemeral", "Vanish After Reading", "stays until they finish reading, then dissolves"],
                ["midnight", "Open at Midnight", "a time capsule, sealed until the new year"],
              ] as [LifecycleMode, string, string][]).map(([m, label, desc]) => (
                <button key={m} type="button"
                  className={`text-left rounded-lg px-4 py-3 bg-paper transition-colors ${lifecycle === m ? "ring-1 ring-ink/40" : ""}`}
                  style={{ boxShadow: "var(--shadow-card)" }}
                  onClick={() => setLifecycle(m)}>
                  <span className="block">{label}</span>
                  <span className="block text-xs text-muted">{desc}</span>
                </button>
              ))}
            </div>
            {lifecycle === "midnight" && (
              <div className="mt-3 flex items-center gap-3 flex-wrap">
                <span className="slip text-faint">midnight, jan 1 {upcomingNewYear()} in</span>
                <select value={zone} onChange={(e) => setZone(e.target.value)}
                  className="bg-transparent slip border border-ink/20 rounded-full px-3 py-1.5">
                  {zones.map((z) => <option key={z} value={z}>{z}</option>)}
                </select>
                <label className="slip text-muted flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={allowEarly} onChange={(e) => setAllowEarly(e.target.checked)} />
                  allow early unlock with the secret key
                </label>
              </div>
            )}
          </section>

          {error && <p className="text-berry text-sm">{error}</p>}

          <button
            type="button"
            onClick={() => void sealAndBake()}
            disabled={sealing || count < 1}
            className="hero-cta self-start disabled:opacity-40"
          >
            {sealing ? "taping it shut…" : "❀ seal & bake box"}
          </button>
        </div>
      </div>

      {sealing && (
        <div className="fixed inset-0 z-40 bg-scrim studio-scrim grid place-items-center">
          <div className="text-center">
            <Parcel3D toName={draft.toName || "you"} paper={draft.seal.paper} tape={draft.seal.tape} wax={draft.seal.wax} />
            <p className="slip text-muted mt-4">taping it shut…</p>
          </div>
        </div>
      )}
    </main>
  );
}
