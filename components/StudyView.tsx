"use client";

import { useState } from "react";
import type { StudyResult, StudySource } from "@/lib/types";
import { SectionLabel } from "./FixResultView";

interface Props {
  result: StudyResult;
  /** Show an item's quote in the document viewer. */
  onJump?: (quote: string, doc?: number) => void;
  touch?: boolean;
}

function Source({ item, onJump }: { item: StudySource; onJump?: Props["onJump"] }) {
  const quote = <span className="flex-1">“{item.quote}”</span>;
  return onJump ? (
    <button
      type="button"
      onClick={() => onJump(item.quote, item.doc)}
      title="Show this passage in the document"
      className="group mt-2 flex w-full items-start gap-2 border-l-2 border-accent bg-stage/60 px-2.5 py-1.5 text-left text-[13px] text-soft hover:bg-accent/10"
    >
      {quote}
      <span className="chrome shrink-0 text-[11px] text-quiet group-hover:text-accent">show →</span>
    </button>
  ) : (
    <p className="mt-2 border-l-2 border-accent bg-stage/60 px-2.5 py-1.5 text-[13px] text-soft">{quote}</p>
  );
}

function Flashcards({ items, onJump, touch }: { items: Extract<StudyResult, { kind: "flashcards" }>["items"]; onJump?: Props["onJump"]; touch?: boolean }) {
  const [flipped, setFlipped] = useState<Set<number>>(new Set());
  const toggle = (i: number) =>
    setFlipped((s) => {
      const n = new Set(s);
      if (n.has(i)) n.delete(i);
      else n.add(i);
      return n;
    });
  return (
    <>
      <SectionLabel>flashcards · {items.length} · tap a card to flip it</SectionLabel>
      <div className={`grid gap-2 ${touch ? "" : "sm:grid-cols-2"}`}>
        {items.map((c, i) => {
          const open = flipped.has(i);
          return (
            <div key={i} className={`border bg-panel ${open ? "border-accent" : "border-line"}`}>
              <button
                type="button"
                onClick={() => toggle(i)}
                aria-expanded={open}
                className="flex min-h-[88px] w-full flex-col items-start gap-1 px-4 py-3 text-left"
              >
                <span className="chrome text-[11px] text-quiet">{open ? "answer" : `card ${i + 1}`}</span>
                <span className={open ? "text-body" : "font-medium text-ink"}>{open ? c.back : c.front}</span>
              </button>
              {open && (
                <div className="px-4 pb-3">
                  <Source item={c} onJump={onJump} />
                </div>
              )}
            </div>
          );
        })}
      </div>
    </>
  );
}

function Quiz({ items, onJump, touch }: { items: Extract<StudyResult, { kind: "quiz" }>["items"]; onJump?: Props["onJump"]; touch?: boolean }) {
  const [picked, setPicked] = useState<Record<number, number>>({});
  const answered = Object.keys(picked).length;
  const score = items.reduce((n, q, i) => n + (picked[i] === q.answer ? 1 : 0), 0);
  const letters = "ABCDEF";
  return (
    <>
      <SectionLabel>
        quiz · {items.length} questions{answered > 0 ? ` · score ${score}/${answered}` : " · pick an answer"}
      </SectionLabel>
      <ol className="space-y-4">
        {items.map((q, i) => {
          const choice = picked[i];
          const done = choice !== undefined;
          return (
            <li key={i} className="border border-line bg-panel px-4 py-3">
              <p className="mb-2 font-medium text-ink">
                {i + 1}. {q.question}
              </p>
              <div className="space-y-1.5">
                {q.options.map((o, j) => {
                  const right = done && j === q.answer;
                  const wrong = done && j === choice && j !== q.answer;
                  return (
                    <button
                      key={j}
                      type="button"
                      disabled={done}
                      onClick={() => setPicked((p) => ({ ...p, [i]: j }))}
                      className={`flex w-full items-start gap-2 border px-3 text-left text-[14px] transition ${touch ? "min-h-11 py-2.5" : "py-1.5"} ${
                        right ? "border-good bg-good/10 text-ink" : wrong ? "border-bad bg-bad/10 text-ink" : "border-line text-body hover:border-quiet disabled:hover:border-line"
                      }`}
                    >
                      <span className="chrome text-quiet">{letters[j]}</span>
                      <span className="flex-1">{o}</span>
                      {right && <span aria-label="correct">✓</span>}
                      {wrong && <span aria-label="wrong">✗</span>}
                    </button>
                  );
                })}
              </div>
              {done && (
                <div className="mt-2 text-[14px] text-soft">
                  {choice === q.answer ? "Correct. " : `The answer is ${letters[q.answer]}. `}
                  {q.explanation}
                  <Source item={q} onJump={onJump} />
                </div>
              )}
            </li>
          );
        })}
      </ol>
      {answered === items.length && (
        <p className="chrome mt-3 text-[12px] text-quiet">
          you got {score} of {items.length} · ask for another quiz for new questions
        </p>
      )}
    </>
  );
}

function Facts({ items, onJump }: { items: Extract<StudyResult, { kind: "facts" }>["items"]; onJump?: Props["onJump"] }) {
  return (
    <>
      <SectionLabel>key facts · {items.length}</SectionLabel>
      <div className="overflow-x-auto border border-line">
        <table className="w-full text-left text-[14px]">
          <tbody>
            {items.map((f, i) => (
              <tr key={i} className="border-b border-line last:border-b-0 align-top">
                <th scope="row" className="w-[38%] bg-panel px-3 py-2 font-medium text-ink">
                  {f.label}
                </th>
                <td className="px-3 py-2 text-body">
                  {f.value}
                  {onJump && (
                    <button
                      type="button"
                      onClick={() => onJump(f.quote, f.doc)}
                      title={`“${f.quote}”`}
                      className="chrome ml-2 text-[11px] text-quiet hover:text-accent"
                    >
                      source →
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

export default function StudyView({ result, onJump, touch }: Props) {
  return (
    <div>
      {result.kind === "flashcards" && <Flashcards items={result.items} onJump={onJump} touch={touch} />}
      {result.kind === "quiz" && <Quiz items={result.items} onJump={onJump} touch={touch} />}
      {result.kind === "facts" && <Facts items={result.items} onJump={onJump} />}
    </div>
  );
}
