"use client";

import { useEffect, useRef, useState } from "react";

interface Mote {
  x: number;
  y: number;
  r: number;
  o: number;
  vx: number;
  vy: number;
}

function makeMotes(w: number, h: number): Mote[] {
  const count = 16 + Math.floor(Math.random() * 7);
  const motes: Mote[] = [];
  for (let i = 0; i < count; i++) {
    const speed = 0.15 + Math.random() * 0.2;
    const angle = Math.random() * Math.PI * 2;
    motes.push({
      x: Math.random() * w,
      y: Math.random() * h,
      r: 0.8 + Math.random() * 1.8,
      o: 0.18 + Math.random() * 0.2,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed * 0.6 - 0.05,
    });
  }
  return motes;
}

export default function AmbientWarmth() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [hearthOn, setHearthOn] = useState(false);
  const audioRef = useRef<{
    ctx: AudioContext;
    noise: AudioBufferSourceNode;
    gain: GainNode;
    crackleTimer: number;
  } | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let motes: Mote[] = [];
    let raf = 0;
    let running = false;

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
      motes = makeMotes(canvas.width, canvas.height);
    };

    const tick = () => {
      if (!running) return;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (const m of motes) {
        m.x += m.vx;
        m.y += m.vy;
        if (m.x < -4) m.x = canvas.width + 4;
        if (m.x > canvas.width + 4) m.x = -4;
        if (m.y < -4) m.y = canvas.height + 4;
        if (m.y > canvas.height + 4) m.y = -4;
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
        const activeMood = document.documentElement.dataset.mood;
        const rgb =
          activeMood === "rose"
            ? "218, 162, 172"
            : activeMood === "daylight"
              ? "186, 174, 162"
              : "226, 190, 132";
        ctx.fillStyle = `rgba(${rgb}, ${m.o})`;
        ctx.fill();
      }
      raf = requestAnimationFrame(tick);
    };

    const start = () => {
      if (reduced.matches || document.hidden || running) return;
      running = true;
      raf = requestAnimationFrame(tick);
    };
    const stop = () => {
      running = false;
      cancelAnimationFrame(raf);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    };

    const onVisibility = () => (document.hidden ? stop() : start());
    const onMotionChange = () => (reduced.matches ? stop() : start());

    resize();
    start();
    window.addEventListener("resize", resize);
    document.addEventListener("visibilitychange", onVisibility);
    reduced.addEventListener("change", onMotionChange);

    return () => {
      stop();
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", onVisibility);
      reduced.removeEventListener("change", onMotionChange);
    };
  }, []);

  useEffect(() => {
    return () => {
      const a = audioRef.current;
      if (a) {
        window.clearInterval(a.crackleTimer);
        a.noise.stop();
        void a.ctx.close();
        audioRef.current = null;
      }
    };
  }, []);

  const startHearth = () => {
    const ctx = new AudioContext();
    const seconds = 2;
    const buffer = ctx.createBuffer(1, ctx.sampleRate * seconds, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < data.length; i++) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.02 * white) / 1.02;
      data[i] = last * 3.5;
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;

    const lowpass = ctx.createBiquadFilter();
    lowpass.type = "lowpass";
    lowpass.frequency.value = 420;

    const gain = ctx.createGain();
    gain.gain.value = 0;
    gain.gain.linearRampToValueAtTime(0.05, ctx.currentTime + 1.2);

    noise.connect(lowpass).connect(gain).connect(ctx.destination);
    noise.start();

    const crackleTimer = window.setInterval(() => {
      if (Math.random() > 0.45) return;
      const dur = 0.02 + Math.random() * 0.03;
      const crackBuf = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * dur), ctx.sampleRate);
      const cd = crackBuf.getChannelData(0);
      for (let i = 0; i < cd.length; i++) {
        cd[i] = (Math.random() * 2 - 1) * (1 - i / cd.length);
      }
      const src = ctx.createBufferSource();
      src.buffer = crackBuf;
      const bp = ctx.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.value = 1400 + Math.random() * 1400;
      bp.Q.value = 1.2;
      const cg = ctx.createGain();
      cg.gain.value = 0.04;
      src.connect(bp).connect(cg).connect(ctx.destination);
      src.start();
    }, 520);

    audioRef.current = { ctx, noise, gain, crackleTimer };
  };

  const stopHearth = () => {
    const a = audioRef.current;
    if (!a) return;
    window.clearInterval(a.crackleTimer);
    a.gain.gain.linearRampToValueAtTime(0, a.ctx.currentTime + 0.4);
    window.setTimeout(() => {
      try {
        a.noise.stop();
      } catch {
        /* already stopped */
      }
      void a.ctx.close();
    }, 450);
    audioRef.current = null;
  };

  const toggleHearth = () => {
    if (hearthOn) {
      stopHearth();
      setHearthOn(false);
    } else {
      startHearth();
      setHearthOn(true);
    }
  };

  return (
    <>
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="fixed inset-0 z-0 pointer-events-none"
      />
      <button
        type="button"
        className="quiet-pill fixed top-4 left-4 z-30"
        onClick={toggleHearth}
        aria-pressed={hearthOn}
      >
        hearth: {hearthOn ? "on" : "off"}
      </button>
    </>
  );
}
