"use client";

import { useEffect, useState } from "react";
import DocketMark from "../DocketMark";
import Fx from "../landing/Fx";

/**
 * Launch screen: the mark and name on the night sky for a moment, then it fades out and calls onDone.
 * Shorter with reduced motion; tapping skips it.
 */
export default function Splash({ onDone }: { onDone: () => void }) {
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const show = setTimeout(() => setLeaving(true), reduced ? 500 : 1400);
    return () => clearTimeout(show);
  }, []);

  useEffect(() => {
    if (!leaving) return;
    const done = setTimeout(onDone, 300);
    return () => clearTimeout(done);
  }, [leaving, onDone]);

  return (
    <div
      role="status"
      aria-label="Loading Docket"
      onClick={() => setLeaving(true)}
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#22163a] transition-opacity duration-300 motion-reduce:transition-none ${
        leaving ? "opacity-0" : "opacity-100"
      }`}
    >
      <div className="pointer-events-none absolute inset-0 opacity-80" aria-hidden>
        <Fx name="shootingStars" fill />
      </div>
      <div className="relative flex flex-col items-center">
        <DocketMark scale={6} className="bob drop-shadow-[0_0_24px_rgba(180,140,255,0.55)]" />
        <p className="font-display mt-6 text-[40px] leading-none text-white">Docket</p>
        <p className="chrome mt-3 text-[13px] text-[#cbbfe6]">read it · quote it</p>
      </div>
      <div className="absolute bottom-[max(32px,env(safe-area-inset-bottom))] flex gap-1.5" aria-hidden>
        {[0, 1, 2].map((i) => (
          <span key={i} className="h-1.5 w-1.5 animate-pulse bg-[#b48cff] motion-reduce:animate-none" style={{ animationDelay: `${i * 160}ms` }} />
        ))}
      </div>
    </div>
  );
}
