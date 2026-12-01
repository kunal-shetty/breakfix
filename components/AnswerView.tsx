import type { AskResult } from "@/lib/types";
import { SectionLabel } from "./FixResultView";

export interface QuoteSource {
  /** Page number for PDFs, null for documents without pages. */
  page: number | null;
}

interface Props {
  result: AskResult;
  /** Where each quote was found, in the same order as result.quotes (null if it couldn't be located). */
  sources?: (QuoteSource | null)[];
  /** Show the quote at this index in the document viewer. */
  onJump?: (index: number) => void;
}

export default function AnswerView({ result, sources, onJump }: Props) {
  if (!result.answerable) {
    return (
      <div className="border border-dashed border-line px-4 py-3">
        <p className="text-soft">{result.answer}</p>
        <p className="chrome mt-2 text-[11px] text-quiet">
          answers come only from your document · try rephrasing, or ask about something it covers
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-5">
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
                      {src.page !== null ? `p. ${src.page}` : "show"} →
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
    </div>
  );
}
