"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export default function OpenPage() {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [error, setError] = useState("");

  const go = () => {
    let slug = code.trim();
    const match = slug.match(/\/b\/([A-Za-z0-9_-]+)/);
    if (match) slug = match[1];
    slug = slug.replace(/^\/+/, "");
    if (!/^[A-Za-z0-9_-]{6,40}$/.test(slug)) {
      setError("that doesn't look like a box code — it looks like “nye-xxxxxxxxxxxx”.");
      return;
    }
    router.push(`/b/${slug}`);
  };

  return (
    <main className="min-h-dvh grid place-items-center px-6">
      <div className="text-center pk-in max-w-sm w-full">
        <h1 className="font-script text-5xl mb-3">have a box code?</h1>
        <p className="text-muted text-sm mb-8">paste the code or the whole link from your message.</p>
        <input
          value={code}
          onChange={(e) => { setCode(e.target.value); setError(""); }}
          onKeyDown={(e) => e.key === "Enter" && go()}
          placeholder="nye-…"
          className="w-full bg-transparent border-b border-ink/30 focus:border-ink/70 outline-none py-2 text-center font-slip tracking-widest text-lg"
        />
        {error && <p className="text-berry text-xs mt-3">{error}</p>}
        <button type="button" className="quiet-pill !text-ink !border-ink/40 mt-6 !px-6 !py-3" onClick={go}>
          find my parcel →
        </button>
      </div>
    </main>
  );
}
