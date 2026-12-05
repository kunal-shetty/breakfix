"use client";

import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import type { Page, Span } from "@/lib/locate";
import { FileTextIcon, MessageIcon, SparkleIcon, XIcon } from "./icons";

interface Props {
  /** The chat's documents (names only matter here, for the tabs). */
  documents: { name: string; ocr?: boolean }[];
  /** Index of the document shown. */
  active: number;
  onSelectDoc: (index: number) => void;
  /** Text and pages of the shown document. */
  text: string;
  pages: Page[];
  /** Passages to highlight (the quotes behind the latest or selected answer). */
  highlights: Span[];
  /** The passage to scroll to; `key` changes each time a jump is requested, even to the same span. */
  focus: (Span & { key: number }) | null;
  onClose: () => void;
  /** Ask the assistant to explain the selected passage. */
  onExplain?: (passage: string) => void;
  /** Put the selected passage in the question box. */
  onAskAbout?: (passage: string) => void;
  /** Leave out the title bar, e.g. inside a sheet that already shows the name and a close button. */
  hideHeader?: boolean;
  /** Phones: the selection actions sit in a bar at the bottom instead of floating over the text. */
  touch?: boolean;
}

const MAX_PASSAGE = 1_200;

/** The document, page by page, with the answer's source passages highlighted. */
export default function DocViewer({
  documents, active, onSelectDoc, text, pages, highlights, focus, onClose, onExplain, onAskAbout, hideHeader, touch,
}: Props) {
  const bodyRef = useRef<HTMLDivElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const [selection, setSelection] = useState<{ text: string; top: number; left: number } | null>(null);

  // Scroll the focused passage into the middle of the panel.
  useEffect(() => {
    if (!focus) return;
    // wait a frame: a jump can switch documents first
    const id = requestAnimationFrame(() => {
      const el = bodyRef.current?.querySelector<HTMLElement>('[data-focus="true"]');
      el?.scrollIntoView({ behavior: "smooth", block: "center" });
    });
    return () => cancelAnimationFrame(id);
  }, [focus, active]);

  // Selected text inside the document → explain / ask about it.
  useEffect(() => {
    if (!onExplain && !onAskAbout) return;
    const onChange = () => {
      const sel = window.getSelection();
      const body = bodyRef.current;
      const wrap = wrapRef.current;
      if (!sel || sel.isCollapsed || !body || !wrap || sel.rangeCount === 0) return setSelection(null);
      const range = sel.getRangeAt(0);
      if (!body.contains(range.commonAncestorContainer)) return setSelection(null);
      const picked = sel.toString().replace(/\s+/g, " ").trim();
      if (picked.length < 3) return setSelection(null);
      const r = range.getBoundingClientRect();
      const w = wrap.getBoundingClientRect();
      setSelection({
        text: picked.length > MAX_PASSAGE ? picked.slice(0, MAX_PASSAGE) + "…" : picked,
        top: r.top - w.top,
        left: Math.min(Math.max(r.left - w.left + r.width / 2, 110), w.width - 110),
      });
    };
    window.document.addEventListener("selectionchange", onChange);
    return () => window.document.removeEventListener("selectionchange", onChange);
  }, [onExplain, onAskAbout]);

  const sorted = useMemo(() => [...highlights].sort((a, b) => a.start - b.start), [highlights]);
  const pageCount = pages.filter((p) => p.n !== null).length;
  const doc = documents[active];

  function act(fn?: (p: string) => void) {
    if (!fn || !selection) return;
    fn(selection.text);
    window.getSelection()?.removeAllRanges();
    setSelection(null);
  }

  const actionButtons = (
    <>
      {onExplain && (
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => act(onExplain)}
          className={`chrome flex items-center gap-1.5 px-2.5 text-[12px] hover:bg-ground/15 ${touch ? "h-11 flex-1 justify-center" : "py-1.5"}`}
        >
          <SparkleIcon width={13} height={13} /> explain
        </button>
      )}
      {onAskAbout && (
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => act(onAskAbout)}
          className={`chrome flex items-center gap-1.5 px-2.5 text-[12px] hover:bg-ground/15 ${touch ? "h-11 flex-1 justify-center" : "py-1.5"}`}
        >
          <MessageIcon width={13} height={13} /> ask about this
        </button>
      )}
    </>
  );

  return (
    <div ref={wrapRef} className="relative flex h-full min-h-0 flex-col bg-ground" data-tour="doc-viewer">
      <div className={`chrome flex items-center gap-2 border-b border-line px-4 py-2.5 ${hideHeader ? "hidden" : ""}`}>
        <FileTextIcon width={14} height={14} className="shrink-0 text-accent" />
        <span className="truncate text-ink" title={doc?.name}>{doc?.name}</span>
        {pageCount > 0 && <span className="shrink-0 text-[11px] text-quiet">{pageCount} pages</span>}
        {doc?.ocr && <span className="shrink-0 border border-line px-1 text-[10px] text-quiet" title="Read from images with OCR">ocr</span>}
        <button onClick={onClose} title="Hide document" aria-label="Hide document" className="ml-auto p-1 text-quiet hover:text-ink">
          <XIcon width={14} height={14} />
        </button>
      </div>

      {documents.length > 1 && (
        <div className="chrome flex shrink-0 gap-1 overflow-x-auto border-b border-line px-3 py-2" role="tablist" aria-label="Documents">
          {documents.map((d, i) => (
            <button
              key={i}
              role="tab"
              aria-selected={i === active}
              onClick={() => onSelectDoc(i)}
              title={d.name}
              className={`max-w-[200px] shrink-0 truncate border px-2.5 text-[12px] ${touch ? "h-10" : "py-1"} ${
                i === active ? "border-accent text-ink" : "border-line text-quiet hover:text-ink"
              }`}
            >
              {i + 1} · {d.name}
            </button>
          ))}
        </div>
      )}

      <div ref={bodyRef} className="min-h-0 flex-1 space-y-4 overflow-y-auto bg-stage/40 p-4">
        {pages.map((page, i) => (
          <section key={`${active}-${i}`} aria-label={page.n !== null ? `Page ${page.n}` : "Document"} className="border border-line bg-panel">
            {page.n !== null && (
              <div className="chrome sticky -top-4 z-10 border-b border-line bg-panel px-4 py-1.5 text-[11px] text-quiet">page {page.n}</div>
            )}
            <div className="px-5 py-4 text-[14px] leading-7 whitespace-pre-wrap text-body">
              <PageText text={text} page={page} highlights={sorted} focus={focus} />
            </div>
          </section>
        ))}
      </div>

      {selection && !touch && (
        <div
          className="absolute z-20 flex -translate-x-1/2 -translate-y-full items-center bg-ink text-ground shadow-[3px_3px_0_var(--accent)]"
          style={{ top: Math.max(selection.top - 8, 40), left: selection.left }}
          role="toolbar"
          aria-label="Selected passage"
        >
          {actionButtons}
        </div>
      )}
      {selection && touch && (
        <div className="flex shrink-0 border-t border-line bg-ink text-ground" role="toolbar" aria-label="Selected passage">
          {actionButtons}
        </div>
      )}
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
