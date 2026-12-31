"use client";

import { useEffect, useRef, type ReactNode } from "react";

export default function StudioShell({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (wrapRef.current) wrapRef.current.scrollTop = 0;
  }, []);

  return (
    <div ref={wrapRef} className="fixed inset-0 z-50 bg-scrim studio-scrim overflow-y-auto overscroll-contain">
      <div className="max-w-3xl mx-auto px-6 py-10 pb-24">
        <header className="flex items-baseline justify-between mb-8">
          <h2 className="font-script text-4xl">{title}</h2>
          <button type="button" className="quiet-pill" onClick={onClose}>
            done
          </button>
        </header>
        {children}
      </div>
    </div>
  );
}
