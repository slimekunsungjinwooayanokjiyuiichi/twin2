"use client";

import type { CSSProperties } from "react";

export type PaperStyle = "sage" | "blush" | "cream" | "ice" | "kraft" | "navy";
export type TapeStyle =
  | "rosewood"
  | "petal"
  | "kraft"
  | "slate"
  | "charcoal"
  | "champagne"
  | "gingham";
export type WaxSeal = "LOVE ♥" | "FOR YOU" | "BESTIE" | "MOM" | "✦" | "NYE ★" | "2027";

export const PAPER_STOCKS: Record<
  PaperStyle,
  { label: string; base: string; dark: boolean }
> = {
  sage: { label: "Mint Sage", base: "#cfd9cb", dark: false },
  blush: { label: "Blush Rose", base: "#ecd6d3", dark: false },
  cream: { label: "Warm Champagne Cream", base: "#f1e6d2", dark: false },
  ice: { label: "Ice Blue", base: "#d7e0e6", dark: false },
  kraft: { label: "Warm Kraft Grey", base: "#c9c0b4", dark: false },
  navy: { label: "Midnight Eve Navy", base: "#2a3148", dark: true },
};

export const TAPE_STYLES: Record<TapeStyle, { label: string; color: string }> = {
  rosewood: { label: "Rosewood", color: "rgba(168, 68, 63, 0.82)" },
  petal: { label: "Petal Pink", color: "rgba(201, 143, 162, 0.88)" },
  kraft: { label: "Warm Kraft", color: "rgba(176, 152, 122, 0.85)" },
  slate: { label: "Slate Blue", color: "rgba(106, 125, 148, 0.85)" },
  charcoal: { label: "Charcoal", color: "rgba(58, 56, 54, 0.82)" },
  champagne: { label: "Champagne Stripe", color: "rgba(198, 159, 89, 0.85)" },
  gingham: { label: "Gingham", color: "rgba(190, 120, 110, 0.7)" },
};

export const WAX_SEALS: WaxSeal[] = ["LOVE ♥", "FOR YOU", "BESTIE", "MOM", "✦"];

interface Parcel3DProps {
  toName: string;
  fromName?: string;
  paper?: PaperStyle;
  tape?: TapeStyle;
  wax?: WaxSeal;
  opened?: boolean;
  interactive?: boolean;
  onTap?: () => void;
  postmark?: boolean;
}

function faceBackground(base: string, shade: string): string {
  return `${shade}, ${base}`;
}

export default function Parcel3D({
  toName,
  fromName,
  paper = "cream",
  tape = "petal",
  wax = "LOVE ♥",
  opened = false,
  interactive = false,
  onTap,
}: Parcel3DProps) {
  const stock = PAPER_STOCKS[paper];
  const tapeColor = TAPE_STYLES[tape].color;
  const nameColor = stock.dark ? "#f3ead9" : "#26201c";
  const fromColor = stock.dark ? "rgba(243, 234, 217, 0.6)" : "rgba(13, 13, 13, 0.5)";

  const topLight = "linear-gradient(180deg, rgba(255,255,255,0.18), rgba(255,255,255,0.04))";
  const frontLight = "linear-gradient(180deg, rgba(255,255,255,0.12), rgba(13,13,13,0.06))";
  const sideShade = "linear-gradient(180deg, rgba(255,255,255,0.06), rgba(13,13,13,0.12))";
  const backShade = "linear-gradient(180deg, rgba(13,13,13,0.08), rgba(13,13,13,0.14))";
  const bottomShade = "linear-gradient(180deg, rgba(13,13,13,0.1), rgba(13,13,13,0.14))";

  const tapeVar = { "--tape-color": tapeColor } as CSSProperties;

  const ginghamOverlay: CSSProperties =
    tape === "gingham"
      ? {
          backgroundImage:
            "repeating-linear-gradient(0deg, rgba(255,255,255,0.35) 0 4px, transparent 4px 8px), repeating-linear-gradient(90deg, rgba(255,255,255,0.35) 0 4px, transparent 4px 8px)",
        }
      : {};
  const champagneOverlay: CSSProperties =
    tape === "champagne"
      ? {
          backgroundImage:
            "repeating-linear-gradient(115deg, rgba(255,244,214,0.5) 0 5px, transparent 5px 12px)",
        }
      : {};
  const tapeOverlay = { ...ginghamOverlay, ...champagneOverlay };

  const stage = (
    <div className="parcel-stage">
      <div className="parcel-bob">
        <div className="parcel-floor" />
        <div className="parcel-cube">
          <div
            className="parcel-face parcel-front"
            style={{ background: faceBackground(stock.base, frontLight) }}
          >
            <span className="parcel-name" style={{ color: nameColor }}>
              {toName || "you"}
            </span>
            <span className="parcel-from" style={{ color: fromColor }}>
              {fromName ? `FROM ${fromName.toUpperCase()}` : "FROM ME"}
            </span>
            <span className="parcel-wax">
              <span>{wax}</span>
            </span>
            <span
              className="parcel-tape"
              style={{
                ...tapeVar,
                ...tapeOverlay,
                position: "absolute",
                top: 0,
                left: "calc(50% - 18px)",
                width: 36,
                height: "100%",
                opacity: opened ? 0.35 : 1,
                transition: "opacity 0.5s ease 0.4s",
              }}
            />
          </div>

          <div
            className="parcel-face parcel-back"
            style={{ background: faceBackground(stock.base, backShade) }}
          >
            <span
              className="parcel-tape"
              style={{
                ...tapeVar,
                ...tapeOverlay,
                position: "absolute",
                top: 0,
                left: "calc(50% - 18px)",
                width: 36,
                height: "100%",
              }}
            />
          </div>

          <div className={`parcel-face parcel-top${opened ? " is-open" : ""}`}>
            <div
              className="parcel-flap parcel-flap-left"
              style={{ background: faceBackground(stock.base, topLight) }}
            />
            <div
              className="parcel-flap parcel-flap-right"
              style={{ background: faceBackground(stock.base, topLight) }}
            />
            <span
              className="parcel-tape tape-top-half tape-top-left"
              style={{ ...tapeVar, ...tapeOverlay }}
            />
            <span
              className="parcel-tape tape-top-half tape-top-right"
              style={{ ...tapeVar, ...tapeOverlay }}
            />
            <span
              className="parcel-tape ribbon-cross-half ribbon-cross-left"
              style={{ ...tapeVar, ...tapeOverlay }}
            />
            <span
              className="parcel-tape ribbon-cross-half ribbon-cross-right"
              style={{ ...tapeVar, ...tapeOverlay }}
            />
            <div className="parcel-bow-tails" style={tapeVar} aria-hidden="true">
              <span className="bow-tail bow-tail-left" />
              <span className="bow-tail bow-tail-right" />
            </div>
            <div className="parcel-bow" style={tapeVar} aria-hidden="true">
              <span className="bow-loop bow-loop-back bow-loop-back-left" />
              <span className="bow-loop bow-loop-back bow-loop-back-right" />
              <span className="bow-loop bow-loop-left" />
              <span className="bow-loop bow-loop-right" />
              <span className="bow-knot" />
            </div>
          </div>

          <div
            className="parcel-face parcel-bottom"
            style={{ background: faceBackground(stock.base, bottomShade) }}
          >
            <span
              className="parcel-tape"
              style={{
                ...tapeVar,
                ...tapeOverlay,
                position: "absolute",
                top: 0,
                left: "calc(50% - 18px)",
                width: 36,
                height: "100%",
              }}
            />
          </div>

          <div
            className="parcel-face parcel-right"
            style={{ background: faceBackground(stock.base, sideShade) }}
          >
            <span className="parcel-tape parcel-ribbon-side" style={{ ...tapeVar, ...tapeOverlay }} />
          </div>
          <div
            className="parcel-face parcel-left"
            style={{ background: faceBackground(stock.base, sideShade) }}
          >
            <span className="parcel-tape parcel-ribbon-side" style={{ ...tapeVar, ...tapeOverlay }} />
          </div>
        </div>
      </div>
    </div>
  );

  if (interactive) {
    return (
      <button
        type="button"
        className="parcel-tap"
        onClick={onTap}
        aria-label={opened ? "the parcel is open" : "tap the parcel to slit it open"}
      >
        {stage}
      </button>
    );
  }
  return stage;
}
