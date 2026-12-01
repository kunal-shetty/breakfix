"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { XIcon } from "./icons";

export interface TourStep {
  /** data-tour value of the element to spotlight; null shows a centred card with no spotlight. */
  target: string | null;
  title: string;
  body: string;
  /** Asked of the page before the step shows, e.g. "mode:doc" to switch modes so the target exists. */
  action?: string;
}

interface Props {
  steps: TourStep[];
  open: boolean;
  onClose: () => void;
  /** Remembers that the tour was seen, so it only starts by itself on a first visit. */
  storageKey: string;
  /** Called once on a first visit; the page opens the tour from it. */
  onAutoStart?: () => void;
  onAction?: (action: string) => void;
}

const PAD = 6; // spotlight padding around the target
const GAP = 12; // space between spotlight and card

function findTarget(name: string): HTMLElement | null {
  for (const el of window.document.querySelectorAll<HTMLElement>(`[data-tour="${name}"]`)) {
    const r = el.getBoundingClientRect();
    if (r.width > 0 && r.height > 0) return el;
  }
  return null;
}

/**
 * A step-by-step guide that points at the real controls: the page dims, the control for each step is
 * cut out of the dim layer, and a card next to it says what it does.
 */
export default function Tour({ steps, open, onClose, storageKey, onAutoStart, onAction }: Props) {
  const [index, setIndex] = useState(0);
  const [rect, setRect] = useState<DOMRect | null>(null);
  const [card, setCard] = useState<{ top: number; left: number; width: number } | null>(null);
  const dir = useRef(1);
  const cardRef = useRef<HTMLDivElement>(null);

  // First visit: start by itself, a moment after the page settles.
  useEffect(() => {
    if (!onAutoStart || localStorage.getItem(storageKey)) return;
    const t = setTimeout(onAutoStart, 700);
    return () => clearTimeout(t);
  }, [onAutoStart, storageKey]);

  const finish = useCallback(() => {
    localStorage.setItem(storageKey, "seen");
    onClose();
  }, [onClose, storageKey]);

  // Reset to the first step whenever the tour opens.
  useEffect(() => {
    if (open) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- reset on open
      setIndex(0);
      dir.current = 1;
    }
  }, [open]);

  const step = steps[index];

  // Run the step's action, then find its target (skipping steps whose control isn't on screen).
  useEffect(() => {
    if (!open || !step) return;
    if (step.action) onAction?.(step.action);
    let frame = 0;
    const settle = setTimeout(() => {
      if (step.target && !findTarget(step.target)) {
        const next = index + dir.current;
        if (next < 0 || next >= steps.length) finish();
        else setIndex(next);
        return;
      }
      if (step.target) findTarget(step.target)?.scrollIntoView({ block: "center", behavior: "smooth" });
      // follow the target while it moves (scrolling, keyboard opening, layout changes)
      const track = () => {
        const el = step.target ? findTarget(step.target) : null;
        setRect(el ? el.getBoundingClientRect() : null);
        frame = requestAnimationFrame(track);
      };
      track();
    }, step.action ? 250 : 30);
    return () => {
      clearTimeout(settle);
      cancelAnimationFrame(frame);
    };
    // onAction and finish are stable enough for the life of a step
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, index]);

  // Place the card below the spotlight if it fits, otherwise above; centred when there's no target.
  useLayoutEffect(() => {
    if (!open) return;
    const vw = window.innerWidth, vh = window.innerHeight;
    const width = Math.min(340, vw - 24);
    const h = cardRef.current?.offsetHeight ?? 180;
    if (!rect) {
      setCard({ top: Math.max(12, (vh - h) / 2), left: (vw - width) / 2, width });
      return;
    }
    const below = rect.bottom + PAD + GAP;
    const above = rect.top - PAD - GAP - h;
    const top = below + h <= vh - 12 ? below : above >= 12 ? above : Math.max(12, vh - h - 12);
    const left = Math.min(Math.max(12, rect.left + rect.width / 2 - width / 2), vw - width - 12);
    setCard({ top, left, width });
  }, [rect, open, index]);

  useEffect(() => {
    if (open) cardRef.current?.focus();
  }, [open, index]);

  const go = (d: 1 | -1) => {
    const next = index + d;
    dir.current = d;
    if (next >= steps.length) finish();
    else if (next >= 0) setIndex(next);
  };

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") finish();
      if (e.key === "ArrowRight") go(1);
      if (e.key === "ArrowLeft") go(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  if (!open || !step) return null;
  const last = index === steps.length - 1;

  return (
    <div className="fixed inset-0 z-[70]" role="presentation">
      {/* dim layer: the spotlight's huge shadow, or a plain scrim for centred steps */}
      {rect ? (
        <div
          aria-hidden
          className="pointer-events-none fixed border-2 border-accent transition-all duration-200 motion-reduce:transition-none"
          style={{
            top: rect.top - PAD,
            left: rect.left - PAD,
            width: rect.width + PAD * 2,
            height: rect.height + PAD * 2,
            boxShadow: "0 0 0 9999px rgba(10, 6, 20, 0.72)",
          }}
        />
      ) : (
        <div aria-hidden className="fixed inset-0 bg-[rgba(10,6,20,0.72)]" />
      )}
      {/* catches taps outside the card so the page underneath isn't used by accident */}
      <div className="fixed inset-0" onClick={(e) => e.stopPropagation()} />

      <div
        ref={cardRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="tour-title"
        aria-describedby="tour-body"
        tabIndex={-1}
        className="fixed border border-line bg-panel p-4 text-ink shadow-[4px_4px_0_var(--accent)] outline-none"
        style={card ?? { visibility: "hidden" }}
      >
        <div className="flex items-start gap-2">
          <p className="chrome flex-1 text-[11px] text-quiet">
            step {index + 1} of {steps.length}
          </p>
          <button onClick={finish} aria-label="Skip the tour" className="-mt-2 -mr-2 flex h-11 w-11 items-center justify-center text-quiet hover:text-ink">
            <XIcon width={16} height={16} />
          </button>
        </div>
        <h2 id="tour-title" className="-mt-2 text-[17px] font-bold">
          {step.title}
        </h2>
        <p id="tour-body" className="mt-1.5 text-[15px] leading-relaxed text-soft">
          {step.body}
        </p>
        <div className="mt-4 flex items-center gap-2">
          {/* progress dots */}
          <div className="flex flex-1 flex-wrap gap-1" aria-hidden>
            {steps.map((_, i) => (
              <span key={i} className={`h-1.5 w-1.5 ${i === index ? "bg-accent" : "bg-line"}`} />
            ))}
          </div>
          {index > 0 && (
            <button onClick={() => go(-1)} className="chrome h-11 border border-line px-4 text-[13px] hover:border-quiet">
              Back
            </button>
          )}
          <button onClick={() => go(1)} className="chrome h-11 bg-ink px-4 text-[13px] text-ground hover:opacity-90">
            {last ? "Done" : "Next"}
          </button>
        </div>
      </div>
    </div>
  );
}

/** The "?" button that replays the tour. */
export function TourButton({ onClick, className }: { onClick: () => void; className?: string }) {
  return (
    <button onClick={onClick} aria-label="Show me around" title="Show me around" data-tour="help" className={className}>
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden>
        <circle cx="12" cy="12" r="9" />
        <path d="M9.6 9.3a2.5 2.5 0 0 1 4.8.9c0 1.7-2.4 2.2-2.4 3.6M12 17h.01" />
      </svg>
    </button>
  );
}
