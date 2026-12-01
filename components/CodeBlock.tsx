"use client";

import { useState } from "react";
import { CheckIcon, CopyIcon } from "./icons";

interface Props {
  code: string;
  language?: string;
  title?: string;
  highlightLines?: number[];
  accent?: "default" | "success";
}

export default function CodeBlock({ code, language, title, highlightLines = [], accent = "default" }: Props) {
  const [copied, setCopied] = useState(false);
  const lines = code.split("\n");
  const marked = new Set(highlightLines);

  async function copy() {
    await navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  return (
    <div className={`border bg-panel ${accent === "success" ? "border-good/40" : "border-line"}`}>
      <div className="chrome flex items-center justify-between border-b border-line px-3 py-2 text-quiet">
        <span className="flex items-center gap-2">
          <span className={`h-2 w-2 ${accent === "success" ? "bg-good" : "bg-accent"}`} />
          <span className="text-ink">{title}</span>
          {language && <span className="border border-line px-1.5 py-0.5">{language}</span>}
        </span>
        <button onClick={copy} className="flex items-center gap-1.5 px-1 py-0.5 hover:text-ink">
          {copied ? <CheckIcon className="text-good" /> : <CopyIcon />}
          {copied ? "copied" : "copy"}
        </button>
      </div>
      <pre className="max-h-[480px] overflow-auto py-3 font-mono text-[13px] leading-6">
        {lines.map((line, i) => (
          <div
            key={i}
            className={`flex border-l-2 ${marked.has(i + 1) ? "border-bad bg-bad/10" : "border-transparent"}`}
          >
            <span className="w-11 shrink-0 pr-4 text-right text-dim select-none">{i + 1}</span>
            <code className="pr-4 whitespace-pre text-zinc-200">{line || " "}</code>
          </div>
        ))}
      </pre>
    </div>
  );
}
