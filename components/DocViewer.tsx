"use client";

import { Fragment, useEffect, useMemo, useRef } from "react";
import type { Page, Span } from "@/lib/locate";
import { FileTextIcon, XIcon } from "./icons";

interface Props {
  name: string;
  text: string;
  pages: Page[];
  /** Passages to highlight (the quotes behind the latest or selected answer). */
  highlights: Span[];
  /** The passage to scroll to; `key` changes each time a jump is requested, even to the same span. */
  focus: (Span & { key: number }) | null;
  onClose: () => void;
  /** Leave out the title bar, e.g. inside a sheet that already shows the name and a close button. */
  hideHeader?: boolean;
}

/** The document, page by page, with the answer's source passages highlighted. */
export default function DocViewer({ name, text, pages, highlights, focus, onClose, hideHeader }: Props) {
  const bodyRef = useRef<HTMLDivElement>(null);

  // Scroll the focused passage into the middle of the panel.
  useEffect(() => {
    if (!focus) return;
    const el = bodyRef.current?.querySelector<HTMLElement>('[data-focus="true"]');
    el?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [focus]);

  const sorted = useMemo(() => [...highlights].sort((a, b) => a.start - b.start), [highlights]);
  const pageCount = pages.filter((p) => p.n !== null).length;

  return (
    <div className="flex h-full min-h-0 flex-col bg-ground" data-tour="doc-viewer">
      <div className={`chrome flex items-center gap-2 border-b border-line px-4 py-2.5 ${hideHeader ? "hidden" : ""}`}>
        <FileTextIcon width={14} height={14} className="shrink-0 text-accent" />
        <span className="truncate text-ink" title={name}>{name}</span>
        {pageCount > 0 && <span className="shrink-0 text-[11px] text-quiet">{pageCount} pages</span>}
        <button onClick={onClose} title="Hide document" aria-label="Hide document" className="ml-auto p-1 text-quiet hover:text-ink">
          <XIcon width={14} height={14} />
        </button>
      </div>

      <div ref={bodyRef} className="min-h-0 flex-1 space-y-4 overflow-y-auto bg-stage/40 p-4">
        {pages.map((page, i) => (
          <section key={i} aria-label={page.n !== null ? `Page ${page.n}` : "Document"} className="border border-line bg-panel">
            {page.n !== null && (
              <div className="chrome sticky -top-4 z-10 border-b border-line bg-panel px-4 py-1.5 text-[11px] text-quiet">page {page.n}</div>
            )}
            <div className="px-5 py-4 text-[14px] leading-7 whitespace-pre-wrap text-body">
              <PageText text={text} page={page} highlights={sorted} focus={focus} />
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}

function PageText({ text, page, highlights, focus }: { text: string; page: Page; highlights: Span[]; focus: Span | null }) {
  const parts: React.ReactNode[] = [];
  let cursor = page.start;
  for (const h of highlights) {
    const s = Math.max(h.start, page.start);
    const e = Math.min(h.end, page.end);
    if (e <= s || s < cursor) continue;
    if (s > cursor) parts.push(text.slice(cursor, s));
    const focused = !!focus && focus.start === h.start && focus.end === h.end;
    parts.push(
      <mark
        key={s}
        data-focus={focused ? "true" : undefined}
        className={`px-0.5 text-ink ${focused ? "flash bg-accent/40 outline-2 outline-accent" : "bg-accent/20"}`}
      >
        {text.slice(s, e)}
      </mark>,
    );
    cursor = e;
  }
  if (cursor < page.end) parts.push(text.slice(cursor, page.end));
  return <Fragment>{parts}</Fragment>;
}
