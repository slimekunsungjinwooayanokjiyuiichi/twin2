"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";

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
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, []);

  useEffect(() => {
    if (mounted && wrapRef.current) wrapRef.current.scrollTop = 0;
  }, [mounted]);

  if (!mounted) return null;

  return createPortal(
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
    </div>,
    document.body
  );
}
