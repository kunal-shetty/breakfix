"use client";

import type { SessionDocument } from "@/lib/sessions";
import type { StudyKind } from "@/lib/types";
import { CardsIcon, ListIcon, QuizIcon, SparkleIcon } from "./icons";

interface Props {
  documents: SessionDocument[];
  onAsk: (question: string) => void;
  onStudy: (kind: StudyKind) => void;
  disabled?: boolean;
  touch?: boolean;
}

export const STUDY_BUTTONS: { kind: StudyKind; label: string; Icon: typeof CardsIcon }[] = [
  { kind: "flashcards", label: "flashcards", Icon: CardsIcon },
  { kind: "quiz", label: "quiz me", Icon: QuizIcon },
  { kind: "facts", label: "key facts", Icon: ListIcon },
];

/**
 * Shown once documents are attached and before the first question: a short summary of each and
 * suggested questions to start from, plus study sets.
 */
export default function DocOverview({ documents, onAsk, onStudy, disabled, touch }: Props) {
  const loadingAny = documents.some((d) => !d.overview);
  const questions = documents.flatMap((d) => d.overview?.questions ?? []).slice(0, documents.length > 1 ? 6 : 4);

  return (
    <div className="step-in w-full space-y-3 text-left" data-tour="doc-overview">
      {documents.map((d, i) =>
        d.overview?.summary ? (
          <div key={d.id ?? i} className="border border-line bg-panel px-4 py-3">
            <p className="chrome mb-1 flex items-center gap-1.5 text-[11px] text-quiet uppercase">
              <SparkleIcon width={12} height={12} className="text-accent" />
              {documents.length > 1 ? d.name : "summary"}
            </p>
            <p className="text-[14px] leading-relaxed text-body">{d.overview.summary}</p>
          </div>
        ) : null,
      )}
      {loadingAny && <p className="chrome cursor-blink text-[11px] text-quiet">summarising</p>}

      {questions.length > 0 && (
        <div>
          <p className="chrome mb-1.5 text-[11px] text-quiet uppercase">try asking</p>
          <div className="flex flex-wrap gap-1.5">
            {questions.map((q, i) => (
              <button
                key={i}
                type="button"
                disabled={disabled}
                onClick={() => onAsk(q)}
                className={`border border-line bg-panel px-3 text-left text-[14px] text-body transition hover:border-accent hover:text-ink disabled:opacity-50 ${touch ? "min-h-11 py-2" : "py-1.5"}`}
              >
                {q}
              </button>
            ))}
          </div>
        </div>
      )}

      <div>
        <p className="chrome mb-1.5 text-[11px] text-quiet uppercase">or study it</p>
        <div className="flex flex-wrap gap-1.5" data-tour="study">
          {STUDY_BUTTONS.map(({ kind, label, Icon }) => (
            <button
              key={kind}
              type="button"
              disabled={disabled}
              onClick={() => onStudy(kind)}
              className={`chip flex items-center gap-1.5 ${touch ? "min-h-11" : ""}`}
            >
              <Icon width={13} height={13} /> {label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
