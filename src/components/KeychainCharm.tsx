"use client";

import { useRef } from "react";
import type { KeychainItem } from "@/lib/schemas";

export default function KeychainCharm({
  item,
  interactive = true,
}: {
  item: KeychainItem;
  interactive?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);

  const onMove = (e: React.PointerEvent) => {
    if (!interactive || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    ref.current.style.setProperty("--ry", `${px * 28}deg`);
    ref.current.style.setProperty("--rx", `${-py * 28}deg`);
  };
  const onLeave = () => {
    ref.current?.style.setProperty("--ry", "0deg");
    ref.current?.style.setProperty("--rx", "0deg");
  };
  const shake = () => {
    const el = ref.current;
    if (!el || !interactive) return;
    el.classList.remove("shake");
    void el.offsetWidth;
    el.classList.add("shake");
  };

  return (
    <div className="charm-stage" onPointerMove={onMove} onPointerLeave={onLeave} onClick={shake}>
      <div className="chain">
        <span className="ring" />
        {Array.from({ length: 9 }).map((_, i) => (
          <span key={i} className="bead" style={{ left: `${18 + i * 8}%`, top: `${Math.abs(4 - i) * 5}px` }} />
        ))}
      </div>
      <div className="charm" ref={ref}>
        <div className="resin" style={{ background: `radial-gradient(circle at 34% 28%, rgba(255,255,255,0.65), ${item.charmTint}cc 58%, ${item.charmTint} 100%)` }}>
          <span className="glitter g1">✦</span>
          <span className="glitter g2">✧</span>
          <span className="glitter g3">✦</span>
          <div className="plate">
            {item.engraving.mode === "text" ? (
              <span className="foil engrave-text">{item.engraving.text || "2027"}</span>
            ) : (
              <svg viewBox="0 0 560 360" preserveAspectRatio="xMidYMid meet" className="w-full h-full p-2">
                {(item.engraving.paths ?? []).map((d, i) => (
                  <g key={i}>
                    <path d={d} stroke="rgba(25,20,16,0.55)" strokeWidth="16" fill="none" strokeLinecap="round" />
                    <path d={d} stroke="#c69f59" strokeWidth="11" fill="none" strokeLinecap="round" />
                    <path d={d} stroke="rgba(255,255,255,0.65)" strokeWidth="3" fill="none" strokeLinecap="round" transform="translate(-1.5 -1.8)" />
                  </g>
                ))}
              </svg>
            )}
          </div>
        </div>
      </div>
      <style jsx>{`
        .charm-stage { width: 264px; margin: 0 auto; cursor: pointer; user-select: none; }
        .chain { position: relative; height: 52px; }
        .ring {
          position: absolute; left: 50%; top: 0; width: 24px; height: 24px;
          margin-left: -12px; border-radius: 999px; border: 3.5px solid #b9b3aa;
          box-shadow: inset 0 1px 1px rgba(255,255,255,0.8), 0 1px 2px rgba(0,0,0,0.25);
        }
        .bead {
          position: absolute; width: 11px; height: 11px; border-radius: 999px;
          background: radial-gradient(circle at 32% 28%, #ffffff, #cfc9c0 45%, #8f887e 100%);
          box-shadow: 0 1px 2px rgba(0,0,0,0.3);
        }
        .charm {
          --rx: 0deg; --ry: 0deg;
          width: 264px; height: 264px;
          transform: rotateY(var(--ry)) rotateX(var(--rx)) scale(1.025);
          transition: transform 0.18s ease-out;
          transform-style: preserve-3d;
        }
        .charm.shake { animation: charm-shake 0.7s cubic-bezier(0.36, 0.07, 0.19, 0.97); }
        .resin {
          width: 264px; height: 264px;
          clip-path: ellipse(35% 45% at 50% 50%);
          backdrop-filter: blur(3px) saturate(1.08);
          position: relative;
          box-shadow:
            inset 0 3px 6px rgba(255,255,255,0.55),
            inset 0 -6px 12px rgba(13,13,13,0.22),
            inset 0 0 0 2px rgba(255,255,255,0.25);
          display: grid; place-items: center;
        }
        .plate {
          width: 132px; height: 132px; border-radius: 999px;
          background: linear-gradient(160deg, #d8d2c8, #b9b0a2);
          background-image: var(--tex-brush), linear-gradient(160deg, #d8d2c8, #b9b0a2);
          box-shadow: inset 0 2px 3px rgba(255,255,255,0.6), inset 0 -3px 6px rgba(0,0,0,0.3);
          display: grid; place-items: center; overflow: hidden;
        }
        .engrave-text {
          font-family: var(--font-courier), "Courier Prime", monospace;
          font-weight: 700; font-size: 30px; letter-spacing: 0.04em;
        }
        .glitter { position: absolute; color: rgba(255,255,255,0.85); filter: blur(0.6px); pointer-events: none; }
        .g1 { top: 52px; left: 74px; font-size: 13px; }
        .g2 { top: 96px; right: 66px; font-size: 10px; }
        .g3 { bottom: 62px; left: 96px; font-size: 11px; }
        @keyframes charm-shake {
          10%, 90% { transform: rotateY(calc(var(--ry) - 3deg)) rotateX(var(--rx)); }
          20%, 80% { transform: rotateY(calc(var(--ry) + 5deg)) rotateX(var(--rx)); }
          30%, 50%, 70% { transform: rotateY(calc(var(--ry) - 8deg)) rotateX(var(--rx)); }
          40%, 60% { transform: rotateY(calc(var(--ry) + 8deg)) rotateX(var(--rx)); }
        }
      `}</style>
    </div>
  );
}
