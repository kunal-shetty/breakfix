import type { AskResult } from "@/lib/types";
import { SectionLabel } from "./FixResultView";

export default function AnswerView({ result }: { result: AskResult }) {
  if (!result.answerable) {
    return (
      <div className="border border-dashed border-line px-4 py-3">
        <p className="text-zinc-300">{result.answer}</p>
        <p className="chrome mt-2 text-[11px] text-quiet">
          answers come only from your document · try rephrasing, or ask about something it covers
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <p className="leading-relaxed whitespace-pre-wrap text-zinc-100">{result.answer}</p>
      {result.quotes.length > 0 && (
        <section>
          <SectionLabel>from the document · {result.quotes.length}</SectionLabel>
          <ul className="space-y-1.5">
            {result.quotes.map((q, i) => (
              <li key={i} className="border-l-2 border-accent bg-panel px-3 py-2 text-sm text-zinc-300">
                “{q.text}”
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
