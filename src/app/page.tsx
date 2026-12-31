"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import Parcel3D from "@/components/Parcel3D";
import { useMood } from "@/components/Mood";
import { readDraftSummary } from "@/lib/draftStore";

export default function LandingPage() {
  const { mood } = useMood();
  const [draftCount, setDraftCount] = useState<number | null>(null);

  useEffect(() => {
    let alive = true;
    void readDraftSummary().then((s) => {
      if (alive && s) setDraftCount(s.itemCount);
    });
    return () => {
      alive = false;
    };
  }, []);

  return (
    <main className="landing-surface grid place-items-center px-6 py-16">
      <div className="hero">
        <div className="hero-mark lift">
          <h1 className="mark">
            <span className="mark-little">a little</span>
            <span className="mark-love">love</span>
            <span className="mark-for">
              {mood === "candlelit" || mood === "midnight" ? "for 2027" : "for you"}
            </span>
          </h1>
        </div>

        <div className="hero-box fade">
          <Parcel3D toName="you" paper="cream" tape="petal" wax="2027" />
        </div>

        <div className="hero-copy lift flex flex-col items-center lg:items-start gap-5">
          <p className="hero-sub">
            Send a warm little box to someone you care about this New Year.
            Packed slowly, sealed with care.
          </p>
          <Link href="/make" className="hero-cta">
            ❀ make your gift box
          </Link>
          {draftCount !== null && (
            <Link
              href="/make"
              className="text-sm text-muted underline underline-offset-4 decoration-dotted hover:text-ink transition-colors"
            >
              continue the box you started ({draftCount}{" "}
              {draftCount === 1 ? "item" : "items"})
            </Link>
          )}
          <Link href="/open" className="quiet-pill">
            have a box code?
          </Link>
        </div>
      </div>
    </main>
  );
}
