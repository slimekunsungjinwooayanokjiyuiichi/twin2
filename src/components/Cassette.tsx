"use client";

export const CASSETTE_COLORS: { id: string; label: string; shell: string }[] = [
  { id: "blush", label: "Blush", shell: "rgba(232, 180, 184, 0.55)" },
  { id: "sage", label: "Sage", shell: "rgba(156, 175, 136, 0.55)" },
  { id: "cream", label: "Cream", shell: "rgba(245, 239, 226, 0.6)" },
  { id: "midnight", label: "Midnight", shell: "rgba(30, 36, 56, 0.55)" },
];

export default function Cassette({
  color,
  label,
  spinning,
  coverUrl,
}: {
  color: string;
  label: string;
  spinning: boolean;
  coverUrl?: string;
}) {
  const shell = CASSETTE_COLORS.find((c) => c.id === color)?.shell ?? CASSETTE_COLORS[2].shell;
  return (
    <div className="cassette" style={{ background: shell }}>
      <div className="label-strip font-hand">{label || "for you, at 11:59"}</div>
      <div className="window">
        <div className={`reel${spinning ? " spin" : ""}`}>
          <span /><span /><span />
        </div>
        <div className="art">
          {coverUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={coverUrl} alt="" className="w-full h-full object-cover rounded-sm" />
          ) : (
            <span className="font-script text-2xl opacity-60">♪</span>
          )}
        </div>
        <div className={`reel${spinning ? " spin" : ""}`}>
          <span /><span /><span />
        </div>
      </div>
      <div className="screws"><i /><i /><i /><i /></div>
      <style jsx>{`
        .cassette {
          width: 320px;
          max-width: 100%;
          height: 200px;
          border-radius: 14px;
          backdrop-filter: blur(6px) saturate(1.1);
          box-shadow:
            inset 0 0 0 1.5px rgba(255, 255, 255, 0.5),
            inset 0 -8px 18px rgba(13, 13, 13, 0.08),
            0 16px 30px -20px rgba(80, 60, 70, 0.6);
          padding: 14px 18px;
          position: relative;
        }
        .cassette::after {
          content: "";
          position: absolute;
          inset: 0;
          border-radius: 14px;
          background-image: var(--tex-paper);
          opacity: 0.25;
          mix-blend-mode: multiply;
          pointer-events: none;
        }
        .label-strip {
          background: #fffdf6;
          border-radius: 6px;
          padding: 4px 12px;
          font-size: 19px;
          color: #26201c;
          box-shadow: inset 0 0 0 1px rgba(13, 13, 13, 0.08);
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }
        .window {
          margin-top: 12px;
          height: 92px;
          border-radius: 10px;
          background: rgba(255, 253, 248, 0.55);
          box-shadow: inset 0 0 0 1px rgba(13, 13, 13, 0.1);
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 0 16px;
          gap: 12px;
        }
        .reel {
          width: 54px;
          height: 54px;
          border-radius: 999px;
          border: 5px solid rgba(38, 32, 28, 0.75);
          position: relative;
          flex-shrink: 0;
          background: rgba(255, 255, 255, 0.5);
        }
        .reel span {
          position: absolute;
          left: 50%;
          top: 50%;
          width: 4px;
          height: 16px;
          background: rgba(38, 32, 28, 0.75);
          transform-origin: 50% 0;
        }
        .reel span:nth-child(1) { transform: translate(-50%, -2px) rotate(0deg); }
        .reel span:nth-child(2) { transform: translate(-50%, -2px) rotate(120deg); }
        .reel span:nth-child(3) { transform: translate(-50%, -2px) rotate(240deg); }
        .reel.spin { animation: reel-spin 2.4s linear infinite; }
        .art {
          width: 64px;
          height: 64px;
          border-radius: 6px;
          overflow: hidden;
          display: grid;
          place-items: center;
          background: rgba(255, 255, 255, 0.6);
          box-shadow: inset 0 0 0 1px rgba(13, 13, 13, 0.08);
        }
        .screws i {
          position: absolute;
          width: 6px;
          height: 6px;
          border-radius: 999px;
          background: radial-gradient(circle at 35% 30%, #fff, #9a938a);
        }
        .screws i:nth-child(1) { top: 6px; left: 6px; }
        .screws i:nth-child(2) { top: 6px; right: 6px; }
        .screws i:nth-child(3) { bottom: 6px; left: 6px; }
        .screws i:nth-child(4) { bottom: 6px; right: 6px; }
        @keyframes reel-spin { to { transform: rotate(360deg); } }
      `}</style>
    </div>
  );
}
