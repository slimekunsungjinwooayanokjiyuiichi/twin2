"use client";

export const MUSIC_BOX_ROWS = ["A", "G", "E", "D", "C", "—"] as const;
export const ROW_FREQS = [880, 783.99, 659.25, 587.33, 523.25, 0];
export const ROW_COLORS = ["#e8b4b8", "#d9a441", "#9caf88", "#7fa8c9", "#c9b8d9", "#d8d2c8"];

let sharedCtx: AudioContext | null = null;
function ctx(): AudioContext {
  if (!sharedCtx || sharedCtx.state === "closed") sharedCtx = new AudioContext();
  if (sharedCtx.state === "suspended") void sharedCtx.resume();
  return sharedCtx;
}

export function pluckTine(ac: AudioContext, dest: AudioNode, freq: number, when: number, velocity = 0.5) {
  if (freq <= 0) return;
  const fundamental = ac.createOscillator();
  fundamental.type = "sine";
  fundamental.frequency.value = freq;

  const chime = ac.createOscillator();
  chime.type = "sine";
  chime.frequency.value = freq * 3.01;

  const chimeGain = ac.createGain();
  chimeGain.gain.value = 0.18;

  const lowpass = ac.createBiquadFilter();
  lowpass.type = "lowpass";
  lowpass.frequency.value = 4200;

  const env = ac.createGain();
  env.gain.setValueAtTime(0.0001, when);
  env.gain.exponentialRampToValueAtTime(velocity, when + 0.008);
  env.gain.exponentialRampToValueAtTime(0.0001, when + 1.25);

  fundamental.connect(lowpass);
  chime.connect(chimeGain).connect(lowpass);
  lowpass.connect(env).connect(dest);
  fundamental.start(when);
  chime.start(when);
  fundamental.stop(when + 1.3);
  chime.stop(when + 1.3);
}

export function previewNote(row: number) {
  const ac = ctx();
  const master = ac.createGain();
  master.gain.value = 0.6;
  master.connect(ac.destination);
  pluckTine(ac, master, ROW_FREQS[row], ac.currentTime + 0.01);
}

export interface SequenceHandle {
  stop: () => void;
  durationSec: number;
}

export function playMusicBox(
  notes: { col: number; row: number }[],
  opts: { bpm?: number; loop?: boolean; onStep?: (col: number) => void; onEnd?: () => void } = {}
): SequenceHandle {
  const ac = ctx();
  const bpm = opts.bpm ?? 112;
  const stepDur = 60 / bpm / 2;
  const master = ac.createGain();
  master.gain.value = 0.55;
  master.connect(ac.destination);

  const totalDur = 16 * stepDur;
  let stopped = false;
  let loopTimer = 0;
  const stepTimers: number[] = [];

  const schedulePass = (startAt: number) => {
    for (const n of notes) {
      if (n.row === 5) continue;
      pluckTine(ac, master, ROW_FREQS[n.row], startAt + n.col * stepDur);
    }
    if (opts.onStep) {
      for (let c = 0; c < 16; c++) {
        stepTimers.push(
          window.setTimeout(() => !stopped && opts.onStep?.(c), Math.max(0, (startAt - ac.currentTime + c * stepDur) * 1000))
        );
      }
    }
  };

  const start = ac.currentTime + 0.06;
  schedulePass(start);
  if (opts.loop) {
    loopTimer = window.setInterval(() => {
      if (!stopped) schedulePass(ac.currentTime + 0.06);
    }, totalDur * 1000);
  } else {
    stepTimers.push(
      window.setTimeout(() => {
        if (!stopped) opts.onEnd?.();
      }, (totalDur + 1.3) * 1000)
    );
  }

  return {
    durationSec: totalDur,
    stop: () => {
      stopped = true;
      window.clearInterval(loopTimer);
      stepTimers.forEach((t) => window.clearTimeout(t));
      master.gain.linearRampToValueAtTime(0, ac.currentTime + 0.1);
      window.setTimeout(() => master.disconnect(), 200);
    },
  };
}

const R = { A: 0, G: 1, E: 2, D: 3, C: 4, hold: 5 } as const;
function seq(entries: [number, number][]): { col: number; row: number }[] {
  return entries.map(([col, row]) => ({ col, row }));
}

export const MUSIC_BOX_PRESETS: Record<string, { col: number; row: number }[]> = {
  "Auld Lang Syne": seq([
    [0, R.C], [1, R.G], [2, R.G], [3, R.E], [4, R.A], [5, R.G], [6, R.E],
    [8, R.E], [9, R.D], [10, R.C], [11, R.D], [12, R.E], [14, R.C],
  ]),
  "Little Star": seq([
    [0, R.C], [1, R.C], [2, R.G], [3, R.G], [4, R.A], [5, R.A], [6, R.G],
    [8, R.E], [9, R.E], [10, R.D], [11, R.D], [12, R.C], [14, R.C],
  ]),
  "Slow Waltz": seq([
    [0, R.C], [2, R.E], [4, R.G], [6, R.A], [8, R.G], [10, R.E], [12, R.D], [14, R.C],
  ]),
  "Midnight Chime": seq([
    [0, R.A], [3, R.E], [6, R.C], [9, R.E], [12, R.A], [15, R.C],
  ]),
};
