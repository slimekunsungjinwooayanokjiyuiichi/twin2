"use client";

import { useState } from "react";
import StudioShell from "./StudioShell";
import Envelope, { LETTER_PAPERS, LETTER_INKS } from "@/components/Envelope";
import type { LetterItem } from "@/lib/schemas";

export default function LetterStudio({
  initial,
  onSave,
  onClose,
}: {
  initial: LetterItem | null;
  onSave: (item: LetterItem | null) => void;
  onClose: () => void;
}) {
  const [letter, setLetter] = useState<LetterItem>(
    initial ?? { paper: "ruled", ink: "#26201c", text: "", postmark: true }
  );
  const [open, setOpen] = useState(true);

  return (
    <StudioShell title="a letter" onClose={onClose}>
      <p className="text-muted text-sm mb-6">
        Write it the way you&apos;d say it out loud. The envelope opens when they tap it.
      </p>

      <div className="flex flex-wrap gap-2 mb-4">
        {LETTER_PAPERS.map((p) => (
          <button
            key={p.id}
            type="button"
            className={`quiet-pill ${letter.paper === p.id ? "!text-ink !border-ink/40" : ""}`}
            onClick={() => setLetter({ ...letter, paper: p.id })}
          >
            {p.label}
          </button>
        ))}
      </div>
      <div className="flex items-center gap-3 mb-4">
        {LETTER_INKS.map((ink) => (
          <button
            key={ink}
            type="button"
            aria-label={`ink ${ink}`}
            onClick={() => setLetter({ ...letter, ink })}
            className="w-7 h-7 rounded-full transition-transform hover:scale-110"
            style={{
              background: ink,
              boxShadow: letter.ink === ink ? "0 0 0 2px var(--sheet), 0 0 0 4px var(--ink)" : "inset 0 0 0 1px rgba(0,0,0,0.15)",
            }}
          />
        ))}
        <label className="slip text-muted flex items-center gap-2 ml-4 cursor-pointer">
          <input
            type="checkbox"
            checked={letter.postmark}
            onChange={(e) => setLetter({ ...letter, postmark: e.target.checked })}
          />
          hand-stamped seal
        </label>
      </div>

      <Envelope letter={letter} open={open} editable onChange={(text) => setLetter({ ...letter, text })} />

      <div className="flex flex-wrap gap-3 justify-center mt-6">
        <button type="button" className="quiet-pill" onClick={() => setOpen(!open)}>
          {open ? "tuck it in" : "open the flap"}
        </button>
        <button
          type="button"
          className="quiet-pill !text-ink !border-ink/40"
          onClick={() => {
            onSave(letter.text.trim() ? letter : null);
            onClose();
          }}
        >
          {letter.text.trim() ? "keep this letter" : "leave it out"}
        </button>
        {initial && (
          <button type="button" className="quiet-pill" onClick={() => { onSave(null); onClose(); }}>
            remove letter
          </button>
        )}
      </div>
    </StudioShell>
  );
}
