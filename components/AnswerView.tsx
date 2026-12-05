"use client";

import { useState } from "react";
import type { AskResult } from "@/lib/types";
import type { Feedback } from "@/lib/sessions";
import { SectionLabel } from "./FixResultView";
import { CheckIcon, CopyIcon, RefreshIcon, ThumbDownIcon, ThumbUpIcon } from "./icons";

export interface QuoteSource {
  /** Page number for PDFs, null for documents without pages. */
  page: number | null;
  /** The document's name when the chat has several, otherwise null. */
  docName?: string | null;
}

interface Props {
  result: AskResult;
  /** Where each quote was found, in the same order as result.quotes (null if it couldn't be located). */
  sources?: (QuoteSource | null)[];
  /** Show the quote at this index in the document viewer. */
  onJump?: (index: number) => void;
  feedback?: Feedback;
  onFeedback?: (value: Feedback) => void;
  onRegenerate?: () => void;
  /** Bigger tap targets on phones. */
  touch?: boolean;
}

function sourceLabel(src: QuoteSource): string {
  const parts = [src.docName ? (src.docName.length > 24 ? src.docName.slice(0, 22) + "…" : src.docName) : "", src.page !== null ? `p. ${src.page}` : ""].filter(Boolean);
  return parts.length ? parts.join(" · ") : "show";
}

/** The answer as text, with its quotes, for copying. */
function answerToText(result: AskResult, sources?: (QuoteSource | null)[]): string {
  const quotes = result.quotes.map((q, i) => {
    const src = sources?.[i];
    const where = src && (src.docName || src.page !== null) ? ` (${sourceLabel(src)})` : "";
    return `> “${q.text}”${where}`;
  });
  return [result.answer, ...(quotes.length ? ["", ...quotes] : [])].join("\n");
}

export default function AnswerView({ result, sources, onJump, feedback, onFeedback, onRegenerate, touch }: Props) {
  const [copied, setCopied] = useState(false);
  const btn = `flex items-center justify-center text-quiet transition hover:text-ink ${touch ? "h-11 w-11" : "h-7 w-7"}`;
  const iconSize = touch ? 17 : 14;

  async function copy() {
    try {
      await navigator.clipboard.writeText(answerToText(result, sources));
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // clipboard blocked: nothing to do
    }
  }

  const actions = (onRegenerate || onFeedback || result.answerable) && (
    <div className="chrome -ml-1.5 flex items-center gap-0.5 text-[11px]" role="group" aria-label="Answer actions">
      {result.answerable && (
        <button type="button" onClick={copy} title="Copy answer and quotes" aria-label="Copy answer" className={btn}>
          {copied ? <CheckIcon width={iconSize} height={iconSize} className="text-good" /> : <CopyIcon width={iconSize} height={iconSize} />}
        </button>
      )}
      {onRegenerate && (
        <button type="button" onClick={onRegenerate} title="Ask again for a different answer" aria-label="Regenerate answer" className={btn}>
          <RefreshIcon width={iconSize} height={iconSize} />
        </button>
      )}
      {onFeedback && (
        <>
          <button
            type="button"
            onClick={() => onFeedback("up")}
            aria-pressed={feedback === "up"}
            title="Good answer"
            aria-label="Good answer"
            className={`${btn} ${feedback === "up" ? "text-accent" : ""}`}
          >
            <ThumbUpIcon width={iconSize} height={iconSize} />
          </button>
          <button
            type="button"
            onClick={() => onFeedback("down")}
            aria-pressed={feedback === "down"}
            title="Bad answer"
            aria-label="Bad answer"
            className={`${btn} ${feedback === "down" ? "text-bad" : ""}`}
          >
            <ThumbDownIcon width={iconSize} height={iconSize} />
          </button>
        </>
      )}
      {feedback && <span className="ml-1 text-dim">thanks · saved with this chat</span>}
    </div>
  );

  if (!result.answerable) {
    return (
      <div className="space-y-2">
        <div className="border border-dashed border-line px-4 py-3">
          <p className="text-soft">{result.answer}</p>
          <p className="chrome mt-2 text-[11px] text-quiet">
            answers come only from your document · try rephrasing, or ask about something it covers
          </p>
        </div>
        {actions}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <p className="leading-relaxed whitespace-pre-wrap text-body">{result.answer}</p>
      {result.quotes.length > 0 && (
        <section>
          <SectionLabel>from the document · {result.quotes.length}</SectionLabel>
          <ul className="space-y-1.5">
            {result.quotes.map((q, i) => {
              const src = sources?.[i];
              const body = (
                <>
                  <span className="flex-1">“{q.text}”</span>
                  {src && (
                    <span className="chrome shrink-0 border border-line px-1.5 py-0.5 text-[11px] text-quiet group-hover:border-accent group-hover:text-accent">
                      {sourceLabel(src)} →
                    </span>
                  )}
                </>
              );
              return (
                <li key={i}>
                  {src && onJump ? (
                    <button
                      type="button"
                      onClick={() => onJump(i)}
                      title="Show this passage in the document"
                      className="group flex w-full items-start gap-3 border-l-2 border-accent bg-panel px-3 py-2 text-left text-sm text-soft transition hover:bg-accent/10"
                    >
                      {body}
                    </button>
                  ) : (
                    <div className="flex items-start gap-3 border-l-2 border-accent bg-panel px-3 py-2 text-sm text-soft">{body}</div>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      )}
      {actions}
    </div>
  );
}

/** An answer while it is being written. The quotes are checked once it is done. */
export function DraftAnswer({ text, label }: { text: string; label: string }) {
  if (!text) return <span className="chrome cursor-blink text-quiet">{label}</span>;
  return (
    <div className="space-y-2" aria-live="polite" aria-busy="true">
      <p className="cursor-blink leading-relaxed whitespace-pre-wrap text-body">{text}</p>
      <p className="chrome text-[11px] text-quiet">checking the quotes against the document…</p>
    </div>
  );
}
