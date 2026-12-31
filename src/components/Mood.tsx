"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";

export type Mood = "candlelit" | "daylight" | "midnight" | "rose";

export const THEMES: { id: Mood; label: string; short: string; swatch: string }[] = [
  { id: "candlelit", label: "candlelit eve", short: "candlelit", swatch: "#f1e6d2" },
  { id: "daylight", label: "daylight studio", short: "daylight", swatch: "#f3f1ef" },
  { id: "midnight", label: "midnight velvet", short: "midnight", swatch: "#1e2438" },
  { id: "rose", label: "rose linen", short: "rose linen", swatch: "#ecd6d3" },
];

const VALID_MOODS = new Set<Mood>(["candlelit", "daylight", "midnight", "rose"]);

const MoodContext = createContext<{ mood: Mood; setMood: (m: Mood) => void }>({
  mood: "candlelit",
  setMood: () => {},
});

export function useMood() {
  return useContext(MoodContext);
}

export function MoodProvider({ children }: { children: ReactNode }) {
  const [mood, setMoodState] = useState<Mood>("candlelit");

  useEffect(() => {
    const saved = (window.localStorage.getItem("allfy-theme") ??
      window.localStorage.getItem("allfy-mood")) as Mood | null;
    if (saved && VALID_MOODS.has(saved)) {
      setMoodState(saved);
      document.documentElement.dataset.mood = saved;
    }
  }, []);

  const setMood = useCallback((m: Mood) => {
    setMoodState(m);
    document.documentElement.dataset.mood = m;
    window.localStorage.setItem("allfy-theme", m);
    window.localStorage.setItem("allfy-mood", m);
  }, []);

  return <MoodContext.Provider value={{ mood, setMood }}>{children}</MoodContext.Provider>;
}

export function MoodToggle() {
  const { mood, setMood } = useMood();
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const current = THEMES.find((t) => t.id === mood) ?? THEMES[0];

  useEffect(() => {
    if (!open) return;
    const onDocClick = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onDocClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDocClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={wrapRef} className="fixed top-4 right-4 z-30 flex flex-col items-end">
      <button
        type="button"
        className="quiet-pill flex items-center gap-2 cursor-pointer"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="change studio theme"
      >
        <span
          className="inline-block w-2.5 h-2.5 rounded-full border border-ink/25"
          style={{ background: current.swatch }}
        />
        <span>{current.label}</span>
      </button>

      {open && (
        <div
          role="menu"
          className="mt-2 rounded-xl p-1.5 min-w-[168px] flex flex-col gap-0.5 fade"
          style={{
            background: "var(--scrim)",
            border: "1px solid color-mix(in srgb, var(--ink) 16%, transparent)",
            boxShadow: "var(--shadow-card)",
          }}
        >
          {THEMES.map((t) => {
            const active = t.id === mood;
            return (
              <button
                key={t.id}
                type="button"
                role="menuitemradio"
                aria-checked={active}
                onClick={() => {
                  setMood(t.id);
                  setOpen(false);
                }}
                className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-left slip transition-colors cursor-pointer ${
                  active ? "text-ink bg-ink/8" : "text-muted hover:text-ink hover:bg-ink/5"
                }`}
              >
                <span
                  className="inline-block w-3 h-3 rounded-full shrink-0 border border-ink/25"
                  style={{ background: t.swatch }}
                />
                <span className="flex-1">{t.label}</span>
                {active && <span aria-hidden="true">·</span>}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
