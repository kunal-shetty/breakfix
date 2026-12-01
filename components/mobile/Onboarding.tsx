"use client";

import { useRef, useState } from "react";
import DocketMark from "../DocketMark";
import { PixelCloud } from "../landing/pixels";
import { FIX_CODE_ENABLED } from "@/lib/features";

// First-run onboarding: four screens you swipe through (or step with the button), each showing one
// thing Docket does. Skip is always available; the last screen hands off to the chat.

const INK = "#3d2766";
const PINK = "#c2306a";
const MAUVE = "#5f4766";

function IllustrationUpload() {
  return (
    <div className="relative flex h-full items-center justify-center">
      <PixelCloud className="absolute top-2 left-4 w-24 opacity-90" />
      <PixelCloud className="absolute right-2 bottom-6 w-20 opacity-80" />
      <DocketMark scale={9} className="bob" label="A document" />
    </div>
  );
}

function IllustrationQuote() {
  return (
    <div className="flex h-full flex-col justify-center gap-3 px-2">
      <p className="ml-auto max-w-[80%] border border-[#3d2766]/20 bg-white px-3 py-2 text-[15px]" style={{ color: INK }}>
        How many days can I work from home?
      </p>
      <div className="flex gap-2">
        <DocketMark scale={1} className="mt-1 shrink-0" />
        <div className="border border-[#3d2766]/20 bg-white px-3 py-2 text-[15px]" style={{ color: INK }}>
          Up to three days per week.
          <p className="mt-2 border-l-2 pl-2 text-[13px]" style={{ borderColor: PINK, color: MAUVE }}>
            “Employees may work remotely up to three days per week.”
          </p>
        </div>
      </div>
    </div>
  );
}

function IllustrationJump() {
  return (
    <div className="flex h-full items-center justify-center">
      <div className="relative w-[220px] border-2 bg-white p-4" style={{ borderColor: INK }}>
        <p className="chrome mb-3 text-[11px]" style={{ color: MAUVE }}>page 3</p>
        {[80, 95, 70].map((w, i) => (
          <span key={i} className="mb-2 block h-2 bg-[#3d2766]/15" style={{ width: `${w}%` }} />
        ))}
        <span className="mb-2 block h-2.5 w-[90%] outline-2 outline-offset-2" style={{ background: "rgba(194,48,106,0.45)", outlineColor: PINK, outlineStyle: "solid" }} />
        {[85, 60].map((w, i) => (
          <span key={i} className="mb-2 block h-2 bg-[#3d2766]/15" style={{ width: `${w}%` }} />
        ))}
        <span className="chrome absolute -right-4 -bottom-4 border-2 bg-white px-2 py-1 text-[12px]" style={{ borderColor: PINK, color: PINK }}>
          p. 3 →
        </span>
      </div>
    </div>
  );
}

function IllustrationCode() {
  const lines = [
    { t: "def add(a, b):", s: "" },
    { t: "    return a - b", s: "bad" },
    { t: "    return a + b", s: "good" },
  ];
  return (
    <div className="flex h-full items-center justify-center">
      <pre className="w-[250px] bg-[#15131d] p-4 font-mono text-[14px] leading-7 text-[#e4e4e7]">
        {lines.map((l, i) => (
          <div
            key={i}
            className={`-mx-4 border-l-4 px-3 ${
              l.s === "bad" ? "border-[#ff6b8b] bg-[#ff6b8b]/15 line-through decoration-[#ff6b8b]" : l.s === "good" ? "border-[#7dff9b] bg-[#7dff9b]/10" : "border-transparent"
            }`}
          >
            {l.t}
          </div>
        ))}
      </pre>
    </div>
  );
}

const SLIDES = [
  {
    title: "Ask your documents",
    body: "Upload a PDF, Word, Markdown or text file and ask anything about it.",
    art: <IllustrationUpload />,
  },
  {
    title: "Quotes, not guesses",
    body: "Every answer quotes your file word for word. If it isn't in there, Docket tells you so.",
    art: <IllustrationQuote />,
  },
  {
    title: "Jump to the source",
    body: "Tap a quote's page button to see exactly where in the document it came from.",
    art: <IllustrationJump />,
  },
  {
    title: "Fixes code too",
    body: "Paste broken code and get every bug explained, plus the complete fix.",
    art: <IllustrationCode />,
  },
].filter((s) => FIX_CODE_ENABLED || s.title !== "Fixes code too");

export default function Onboarding({ onFinish }: { onFinish: () => void }) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const last = index === SLIDES.length - 1;

  function goTo(i: number) {
    const el = trackRef.current;
    if (!el) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollTo({ left: i * el.clientWidth, behavior: reduced ? "auto" : "smooth" });
  }

  return (
    <div className="fixed inset-0 flex flex-col bg-[#f4c3b8] pt-[env(safe-area-inset-top)] pb-[max(16px,env(safe-area-inset-bottom))]">
      <div className="flex h-14 shrink-0 items-center justify-between px-4">
        <div className="flex items-center gap-2">
          <DocketMark scale={1} />
          <span className="font-display text-[22px] leading-none" style={{ color: INK }}>Docket</span>
        </div>
        {!last && (
          <button onClick={onFinish} className="chrome flex h-11 items-center px-3 text-[14px] active:opacity-60" style={{ color: INK }}>
            Skip
          </button>
        )}
      </div>

      {/* swipeable slides */}
      <div
        ref={trackRef}
        onScroll={(e) => {
          const el = e.currentTarget;
          setIndex(Math.round(el.scrollLeft / el.clientWidth));
        }}
        aria-roledescription="carousel"
        aria-label="What Docket does"
        className="flex min-h-0 flex-1 snap-x snap-mandatory overflow-x-auto overscroll-x-contain [scrollbar-width:none]"
      >
        {SLIDES.map((s, i) => (
          <section
            key={s.title}
            aria-roledescription="slide"
            aria-label={`${i + 1} of ${SLIDES.length}: ${s.title}`}
            className="flex w-full shrink-0 snap-center flex-col px-6"
          >
            <div className="min-h-0 flex-1 py-4">{s.art}</div>
            <div className="shrink-0 pb-4">
              <h2 className="text-[30px] leading-tight font-extrabold tracking-tight" style={{ color: INK }}>
                {s.title}
              </h2>
              <p className="mt-2 text-[17px] leading-relaxed" style={{ color: MAUVE }}>
                {s.body}
              </p>
            </div>
          </section>
        ))}
      </div>

      {/* dots (each a 44px tap target) + next */}
      <div className="shrink-0 px-6">
        <div className="mb-3 flex justify-center" role="tablist" aria-label="Choose a slide">
          {SLIDES.map((s, i) => (
            <button
              key={s.title}
              role="tab"
              aria-selected={i === index}
              aria-label={`Slide ${i + 1}: ${s.title}`}
              onClick={() => goTo(i)}
              className="flex h-11 w-9 items-center justify-center"
            >
              <span className={`block h-2 transition-all motion-reduce:transition-none ${i === index ? "w-6" : "w-2 opacity-40"}`} style={{ background: i === index ? PINK : INK }} />
            </button>
          ))}
        </div>
        <button
          onClick={() => (last ? onFinish() : goTo(index + 1))}
          className="px-corners chrome flex h-12 w-full items-center justify-center bg-[#c2306a] text-[14px] text-white uppercase shadow-[0_3px_0_#7d1d44] active:translate-y-[3px] active:shadow-none"
        >
          {last ? "Get started" : "Next"}
        </button>
      </div>
    </div>
  );
}
