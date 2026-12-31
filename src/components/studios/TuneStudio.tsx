"use client";

import { useEffect, useRef, useState } from "react";
import StudioShell from "./StudioShell";
import Cassette, { CASSETTE_COLORS } from "@/components/Cassette";
import {
  MUSIC_BOX_ROWS,
  ROW_COLORS,
  MUSIC_BOX_PRESETS,
  playMusicBox,
  previewNote,
  type SequenceHandle,
} from "@/lib/audioSynth";
import type { TuneOrTrackItem, NormalizedTrack } from "@/lib/schemas";

export default function TuneStudio({
  initial,
  onSave,
  onClose,
}: {
  initial: TuneOrTrackItem | null;
  onSave: (item: TuneOrTrackItem | null) => void;
  onClose: () => void;
}) {
  const [tab, setTab] = useState<"song" | "musicbox">(initial?.mode ?? "song");
  const [cassetteColor, setCassetteColor] = useState(initial?.cassetteColor ?? "blush");
  const [dedication, setDedication] = useState(initial?.dedication ?? "");
  const [song, setSong] = useState<TuneOrTrackItem["song"] | undefined>(initial?.song);
  const [notes, setNotes] = useState<{ col: number; row: number }[]>(
    initial?.notes ?? MUSIC_BOX_PRESETS["Auld Lang Syne"]
  );

  const [query, setQuery] = useState("");
  const [source, setSource] = useState<"itunes" | "audius" | "deezer">("itunes");
  const [results, setResults] = useState<NormalizedTrack[]>([]);
  const [searching, setSearching] = useState(false);
  const searchTimer = useRef(0);
  const previewAudio = useRef<HTMLAudioElement | null>(null);
  const [previewingId, setPreviewingId] = useState<string | null>(null);
  const [playing, setPlaying] = useState(false);
  const [step, setStep] = useState(-1);
  const seqRef = useRef<SequenceHandle | null>(null);

  useEffect(() => {
    return () => {
      previewAudio.current?.pause();
      seqRef.current?.stop();
    };
  }, []);

  const runSearch = (q: string, src: string) => {
    window.clearTimeout(searchTimer.current);
    if (q.trim().length < 2) { setResults([]); return; }
    searchTimer.current = window.setTimeout(async () => {
      setSearching(true);
      try {
        const res = await fetch(`/api/music/search?q=${encodeURIComponent(q)}&source=${src}`);
        const data = await res.json();
        setResults(data.results ?? []);
      } catch { setResults([]); }
      finally { setSearching(false); }
    }, 400);
  };

  const previewTrack = (t: NormalizedTrack) => {
    previewAudio.current?.pause();
    if (previewingId === t.id) { setPreviewingId(null); return; }
    const audio = new Audio(t.audioUrl);
    audio.onended = () => setPreviewingId(null);
    void audio.play();
    previewAudio.current = audio;
    setPreviewingId(t.id);
  };

  const pickTrack = (t: NormalizedTrack) => {
    previewAudio.current?.pause();
    setPreviewingId(null);
    setSong({
      source: t.source, title: t.title, artist: t.artist, album: t.album,
      coverUrl: t.coverUrl, audioUrl: t.audioUrl, externalUrl: t.externalUrl,
    });
  };

  const toggleNote = (col: number, row: number) => {
    if (row === 5) return;
    setNotes((prev) => {
      const exists = prev.some((n) => n.col === col && n.row === row);
      if (exists) return prev.filter((n) => !(n.col === col && n.row === row));
      previewNote(row);
      return [...prev.filter((n) => n.col !== col), { col, row }];
    });
  };

  const playSeq = () => {
    if (playing) {
      seqRef.current?.stop();
      seqRef.current = null;
      setPlaying(false);
      setStep(-1);
      return;
    }
    seqRef.current = playMusicBox(notes, {
      loop: true,
      onStep: setStep,
    });
    setPlaying(true);
  };

  const save = () => {
    if (tab === "song" && song) {
      onSave({ mode: "song", cassetteColor, dedication, song });
    } else if (tab === "musicbox" && notes.length > 0) {
      onSave({ mode: "musicbox", cassetteColor, dedication, notes });
    } else {
      onSave(null);
    }
    seqRef.current?.stop();
    previewAudio.current?.pause();
    onClose();
  };

  return (
    <StudioShell title="soundtrack & tune" onClose={onClose}>
      <div className="flex gap-2 mb-6">
        <button type="button" className={`quiet-pill ${tab === "song" ? "!text-ink !border-ink/40" : ""}`} onClick={() => setTab("song")}>
          a real song
        </button>
        <button type="button" className={`quiet-pill ${tab === "musicbox" ? "!text-ink !border-ink/40" : ""}`} onClick={() => setTab("musicbox")}>
          punch a music box
        </button>
      </div>

      {tab === "song" && (
        <div className="lift">
          <div className="flex gap-3 items-center mb-3 flex-wrap">
            <input
              value={query}
              onChange={(e) => { setQuery(e.target.value); runSearch(e.target.value, source); }}
              placeholder="search a song… “Auld Lang Syne”, “Laufey”, “Hindi acoustic”"
              className="flex-1 min-w-56 bg-transparent border-b border-ink/25 focus:border-ink/60 outline-none py-2 text-lg"
            />
            {(["itunes", "audius", "deezer"] as const).map((s) => (
              <button key={s} type="button" className={`quiet-pill ${source === s ? "!text-ink" : ""}`}
                onClick={() => { setSource(s); runSearch(query, s); }}>
                {s}
              </button>
            ))}
          </div>
          <p className="slip text-faint mb-4">
            itunes & deezer play 30-second previews · audius streams full indie tracks
          </p>
          {searching && <p className="slip text-faint">digging through the record crate…</p>}
          <div className="flex flex-col gap-2 max-h-72 overflow-y-auto pr-1">
            {results.map((t) => (
              <div key={`${t.source}-${t.id}`} className={`flex items-center gap-3 rounded-lg p-2 bg-white/60 ${song?.audioUrl === t.audioUrl ? "ring-1 ring-ink/40" : ""}`}>
                {t.coverUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={t.coverUrl} alt="" className="w-11 h-11 rounded object-cover" />
                ) : <div className="w-11 h-11 rounded bg-sheet grid place-items-center font-script">♪</div>}
                <div className="flex-1 min-w-0">
                  <p className="truncate text-sm">{t.title}</p>
                  <p className="truncate text-xs text-muted">{t.artist}</p>
                </div>
                <button type="button" className="quiet-pill" onClick={() => previewTrack(t)}>
                  {previewingId === t.id ? "■ stop" : "▶ preview"}
                </button>
                <button type="button" className="quiet-pill !text-ink" onClick={() => pickTrack(t)}>pick</button>
              </div>
            ))}
          </div>
          {song && (
            <p className="font-hand text-xl mt-4">
              picked: {song.title} — {song.artist}
            </p>
          )}
        </div>
      )}

      {tab === "musicbox" && (
        <div className="lift">
          <div className="flex gap-2 flex-wrap mb-4">
            {Object.keys(MUSIC_BOX_PRESETS).map((name) => (
              <button key={name} type="button" className="quiet-pill" onClick={() => setNotes(MUSIC_BOX_PRESETS[name])}>
                {name}
              </button>
            ))}
            <button type="button" className="quiet-pill" onClick={() => setNotes([])}>clear</button>
            <button type="button" className="quiet-pill !text-ink !border-ink/40" onClick={playSeq}>
              {playing ? "■ stop the crank" : "▶ turn the crank"}
            </button>
          </div>
          <div className="overflow-x-auto pb-2">
            <div className="grid gap-1" style={{ gridTemplateColumns: "28px repeat(16, 26px)" }}>
              {MUSIC_BOX_ROWS.map((rowLabel, row) => (
                <div key={rowLabel} className="contents">
                  <span className="slip text-faint grid place-items-center">{rowLabel}</span>
                  {Array.from({ length: 16 }).map((_, col) => {
                    const active = notes.some((n) => n.col === col && n.row === row);
                    const isHold = row === 5;
                    return (
                      <button
                        key={col}
                        type="button"
                        disabled={isHold}
                        onClick={() => toggleNote(col, row)}
                        aria-label={`${rowLabel} step ${col + 1}`}
                        className="h-6 transition-all duration-200"
                        style={{
                          borderRadius: active ? 999 : 3,
                          background: active ? ROW_COLORS[row] : isHold ? "rgba(13,13,13,0.04)" : "rgba(13,13,13,0.08)",
                          boxShadow: step === col && playing ? "0 0 0 1.5px var(--ink)" : "none",
                          opacity: isHold ? 0.5 : 1,
                        }}
                      />
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      <div className="mt-8">
        <p className="slip text-muted mb-2">cassette shell</p>
        <div className="flex gap-2 mb-4">
          {CASSETTE_COLORS.map((c) => (
            <button key={c.id} type="button" className={`quiet-pill ${cassetteColor === c.id ? "!text-ink !border-ink/40" : ""}`}
              onClick={() => setCassetteColor(c.id)}>
              {c.label}
            </button>
          ))}
        </div>
        <input
          value={dedication}
          onChange={(e) => setDedication(e.target.value.slice(0, 200))}
          placeholder="a dedication… “press play at 11:59 PM”"
          className="w-full max-w-md bg-transparent border-b border-ink/25 focus:border-ink/60 outline-none py-2 font-hand text-xl mb-6"
        />
        <div className="grid place-items-center">
          <Cassette
            color={cassetteColor}
            label={dedication || (song ? `${song.title} — ${song.artist}` : "a little tune")}
            spinning={playing || previewingId !== null}
            coverUrl={song?.coverUrl}
          />
        </div>
      </div>

      <div className="flex justify-center gap-3 mt-8">
        <button type="button" className="quiet-pill !text-ink !border-ink/40" onClick={save}>
          keep this cassette
        </button>
        {initial && (
          <button type="button" className="quiet-pill" onClick={() => { onSave(null); seqRef.current?.stop(); onClose(); }}>
            remove cassette
          </button>
        )}
      </div>
    </StudioShell>
  );
}
