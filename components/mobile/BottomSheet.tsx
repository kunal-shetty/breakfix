"use client";

import { useEffect, useRef } from "react";
import { XIcon } from "../icons";

interface Props {
  open: boolean;
  onClose: () => void;
  title: string;
  /** "tall" fills most of the screen (document viewer); "auto" fits its content up to 85% height. */
  size?: "auto" | "tall";
  children: React.ReactNode;
}

/**
 * A modal sheet that slides up from the bottom, the standard mobile pattern for secondary screens.
 * Scrim tap, the close button and Escape all dismiss it; focus moves into it while open.
 */
export default function BottomSheet({ open, onClose, title, size = "auto", children }: Props) {
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const prev = window.document.activeElement as HTMLElement | null;
    panelRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    // keep the page behind from scrolling while the sheet is up
    const overflow = window.document.body.style.overflow;
    window.document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      window.document.body.style.overflow = overflow;
      prev?.focus?.();
    };
  }, [open, onClose]);

  return (
    <div className={`fixed inset-0 z-50 ${open ? "" : "pointer-events-none"}`} aria-hidden={!open}>
      {/* scrim */}
      <div
        onClick={onClose}
        className={`absolute inset-0 bg-black/60 transition-opacity duration-200 ${open ? "opacity-100" : "opacity-0"}`}
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
        className={`absolute inset-x-0 bottom-0 flex flex-col border-t border-line bg-ground pb-[env(safe-area-inset-bottom)] outline-none transition-transform duration-250 ease-out motion-reduce:transition-none ${
          size === "tall" ? "h-[92dvh]" : "max-h-[85dvh]"
        } ${open ? "translate-y-0" : "translate-y-full"}`}
      >
        <div className="flex justify-center pt-2.5 pb-1" aria-hidden>
          <span className="h-1 w-10 bg-line" />
        </div>
        <div className="flex min-h-[52px] items-center gap-2 border-b border-line pr-1 pl-4">
          <h2 className="font-display flex-1 truncate text-[20px]">{title}</h2>
          <button onClick={onClose} aria-label={`Close ${title.toLowerCase()}`} className="flex h-11 w-11 items-center justify-center text-quiet active:bg-ink/10">
            <XIcon width={18} height={18} />
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">{open && children}</div>
      </div>
    </div>
  );
}
