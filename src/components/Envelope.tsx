"use client";

import type { CSSProperties } from "react";
import type { LetterItem } from "@/lib/schemas";

export const LETTER_PAPERS: { id: LetterItem["paper"]; label: string }[] = [
  { id: "cream", label: "Cream Card" },
  { id: "ruled", label: "Ruled Sheet" },
  { id: "grid", label: "Grid Paper" },
  { id: "airmail", label: "Airmail" },
  { id: "gold", label: "Gold Edge" },
];

export const LETTER_INKS = ["#26201c", "#1e2438", "#a8443f", "#556b52", "#4a5a78"];

function paperBackground(paper: LetterItem["paper"]): CSSProperties {
  switch (paper) {
    case "ruled":
      return {
        background:
          "repeating-linear-gradient(transparent, transparent 31px, rgba(13,13,13,0.08) 31px, rgba(13,13,13,0.08) 32px), #fffdf6",
      };
    case "grid":
      return {
        background:
          "repeating-linear-gradient(0deg, transparent, transparent 15px, rgba(13,13,13,0.06) 15px, rgba(13,13,13,0.06) 16px), repeating-linear-gradient(90deg, transparent, transparent 15px, rgba(13,13,13,0.06) 15px, rgba(13,13,13,0.06) 16px), #fffdf6",
      };
    case "airmail":
      return {
        background: "#fffdf6",
        border: "6px solid transparent",
        borderImage:
          "repeating-linear-gradient(45deg, #a8443f 0 12px, #fffdf6 12px 24px, #4a5a78 24px 36px, #fffdf6 36px 48px) 6",
      };
    case "gold":
      return { background: "#f8efd9", boxShadow: "inset 0 0 0 3px #c69f59, 0 8px 22px -14px rgba(80,60,70,0.5)" };
    default:
      return { background: "#fffdf6" };
  }
}

export default function Envelope({
  letter,
  open,
  editable = false,
  onChange,
}: {
  letter: LetterItem;
  open: boolean;
  editable?: boolean;
  onChange?: (text: string) => void;
}) {
  return (
    <div className="env-stage">
      <div className={`env${open ? " open" : ""}`}>
        <div className="env-paper grain" style={paperBackground(letter.paper)}>
          {editable ? (
            <textarea
              value={letter.text}
              onChange={(e) => onChange?.(e.target.value.slice(0, 4000))}
              placeholder="write it the way you'd say it out loud…"
              className="env-text w-full h-full resize-none bg-transparent outline-none"
              style={{ color: letter.ink }}
            />
          ) : (
            <p className="env-text whitespace-pre-wrap" style={{ color: letter.ink }}>
              {letter.text}
            </p>
          )}
          {letter.postmark && <span className="env-postmark slip">DEC 31 · 2026 → 2027</span>}
        </div>
        <div className="env-pocket" />
        <div className="env-flap" />
      </div>
      <style jsx>{`
        .env-stage {
          width: 520px;
          max-width: 100%;
          height: 340px;
          perspective: 1600px;
          margin: 150px auto 40px;
          position: relative;
        }
        .env {
          position: relative;
          width: 520px;
          height: 340px;
          max-width: 100%;
          transform-style: preserve-3d;
        }
        .env-paper {
          position: absolute;
          left: 20px;
          right: 20px;
          top: 10px;
          height: 400px;
          padding: 22px 26px;
          border-radius: 4px;
          box-shadow: 0 10px 26px -16px rgba(80, 60, 70, 0.55);
          transform: translateY(104px);
          transition: transform 0.8s cubic-bezier(0.32, 0.86, 0.24, 1) 0.22s;
          z-index: 1;
          overflow: hidden;
        }
        .env.open .env-paper {
          transform: translateY(-130px);
        }
        .env:not(.open) .env-paper {
          transition: transform 0.8s cubic-bezier(0.32, 0.86, 0.24, 1);
        }
        .grain::after {
          content: "";
          position: absolute;
          inset: 0;
          background-image: var(--tex-paper);
          opacity: 0.4;
          mix-blend-mode: multiply;
          pointer-events: none;
        }
        .env-text {
          font-family: var(--font-caveat), "Caveat", cursive;
          font-size: 22px;
          line-height: 32px;
          position: relative;
          z-index: 1;
        }
        .env-postmark {
          position: absolute;
          top: 12px;
          right: 16px;
          font-size: 9px;
          color: rgba(13, 13, 13, 0.4);
          transform: rotate(-4deg);
          z-index: 1;
        }
        .env-pocket {
          position: absolute;
          inset: 0;
          background: linear-gradient(180deg, #efe4d2, #e7d9c4);
          clip-path: polygon(0 0, 50% 46%, 100% 0, 100% 100%, 0 100%);
          box-shadow: inset 0 0 0 1px rgba(13, 13, 13, 0.08);
          z-index: 2;
        }
        .env-pocket::after {
          content: "";
          position: absolute;
          inset: 0;
          background-image: var(--tex-paper);
          opacity: 0.5;
          mix-blend-mode: multiply;
        }
        .env-flap {
          position: absolute;
          left: 0;
          right: 0;
          top: 0;
          height: 190px;
          background: linear-gradient(180deg, #e9dcc8, #e2d3bc);
          clip-path: polygon(0 0, 100% 0, 50% 100%);
          transform-origin: top center;
          transform: rotateX(0deg);
          transition: transform 0.9s cubic-bezier(0.32, 0.86, 0.24, 1);
          z-index: 3;
          box-shadow: inset 0 0 0 1px rgba(13, 13, 13, 0.06);
        }
        .env.open .env-flap {
          transform: rotateX(-172deg) translateZ(1px);
          z-index: 0;
          transition: transform 0.9s cubic-bezier(0.32, 0.86, 0.24, 1), z-index 0s 0.45s;
        }
        .env:not(.open) .env-flap {
          transition: transform 0.9s cubic-bezier(0.32, 0.86, 0.24, 1) 0.3s, z-index 0s 0.3s;
        }
      `}</style>
    </div>
  );
}
