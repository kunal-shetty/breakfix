import type { FixResult, Severity } from "@/lib/types";
import CodeBlock from "./CodeBlock";

const SEVERITY_STYLE: Record<Severity, string> = {
  error: "border-bad/60 text-bad",
  warning: "border-warn/60 text-warn",
  suggestion: "border-info/60 text-info",
};

export function SectionLabel({ children }: { children: React.ReactNode }) {
  return <h3 className="chrome mb-3 text-[11px] text-quiet uppercase">{children}</h3>;
}

export default function FixResultView({ result }: { result: FixResult }) {
  const counts = result.issues.reduce<Record<Severity, number>>(
    (acc, i) => ({ ...acc, [i.severity]: acc[i.severity] + 1 }),
    { error: 0, warning: 0, suggestion: 0 },
  );

  return (
    <div className="space-y-7">
      <section>
        <p className="leading-relaxed text-zinc-200">{result.summary || "Review complete."}</p>
        <div className="chrome mt-3 flex flex-wrap gap-1.5">
          {(Object.keys(counts) as Severity[]).map((s) =>
            counts[s] ? (
              <span key={s} className={`border px-2 py-1 ${SEVERITY_STYLE[s]}`}>
                {counts[s]} {s}
                {counts[s] > 1 ? "s" : ""}
              </span>
            ) : null,
          )}
        </div>
      </section>

      <section>
        <SectionLabel>what was wrong · {result.issues.length}</SectionLabel>
        {result.issues.length === 0 ? (
          <p className="text-zinc-300">No problems found. Your code looks correct.</p>
        ) : (
          <ol className="space-y-2">
            {result.issues.map((issue, idx) => (
              <li key={idx} className="border border-line bg-panel p-4 transition hover:border-quiet">
                <div className="mb-3 flex flex-wrap items-center gap-2">
                  <span className="chrome text-quiet">{String(idx + 1).padStart(2, "0")}</span>
                  <span className="font-medium text-ink">{issue.title}</span>
                  <span className={`chrome border px-1.5 py-0.5 text-[11px] ${SEVERITY_STYLE[issue.severity]}`}>
                    {issue.severity}
                  </span>
                  {issue.line !== null && (
                    <span className="chrome border border-line px-1.5 py-0.5 text-[11px] text-quiet">
                      L{issue.line}
                    </span>
                  )}
                </div>
                <dl className="grid gap-2 text-sm sm:grid-cols-[72px_1fr]">
                  <dt className="chrome pt-1 text-[11px] text-quiet">problem</dt>
                  <dd className="text-zinc-200">{issue.problem}</dd>
                  <dt className="chrome pt-1 text-[11px] text-quiet">why</dt>
                  <dd className="text-zinc-400">{issue.why}</dd>
                  <dt className="chrome pt-1 text-[11px] text-quiet">fix</dt>
                  <dd className="text-good">{issue.fix}</dd>
                </dl>
              </li>
            ))}
          </ol>
        )}
      </section>

      <section>
        <SectionLabel>complete fixed code</SectionLabel>
        <CodeBlock code={result.fixedCode} language={result.language} title="fixed" accent="success" />
      </section>
    </div>
  );
}
