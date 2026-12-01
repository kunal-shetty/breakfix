"use client";

import { useRef, useState } from "react";
import { ArrowUpIcon, ChevronDownIcon, MessageIcon, PaperclipIcon } from "./icons";

export const LANGUAGES = [
  "auto", "python", "javascript", "typescript", "java", "c", "cpp", "csharp", "go", "rust", "php", "ruby", "sql",
];

const EXT_TO_LANG: Record<string, string> = {
  py: "python", js: "javascript", jsx: "javascript", ts: "typescript", tsx: "typescript", java: "java",
  c: "c", h: "c", cpp: "cpp", cc: "cpp", hpp: "cpp", cs: "csharp", go: "go", rs: "rust", php: "php",
  rb: "ruby", sql: "sql",
};

interface Props {
  code: string;
  setCode: (v: string) => void;
  context: string;
  setContext: (v: string) => void;
  language: string;
  setLanguage: (v: string) => void;
  loading: boolean;
  onSubmit: () => void;
  compact?: boolean;
}

export function Kbd({ children }: { children: React.ReactNode }) {
  return <kbd className="border border-line px-1.5 py-0.5 text-[11px] text-quiet">{children}</kbd>;
}

export function SendButton({ disabled, loading, onClick, title }: { disabled: boolean; loading: boolean; onClick: () => void; title: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      title={title}
      data-tour="send"
      className="chip chip-primary chrome flex h-9 items-center gap-2 px-3"
    >
      {loading ? <span className="cursor-blink">wait</span> : <><ArrowUpIcon /> send</>}
    </button>
  );
}

export default function Composer({
  code, setCode, context, setContext, language, setLanguage, loading, onSubmit, compact,
}: Props) {
  const [showContext, setShowContext] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const canSend = code.trim().length > 0 && !loading;

  function onFile(file: File) {
    const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
    if (EXT_TO_LANG[ext]) setLanguage(EXT_TO_LANG[ext]);
    file.text().then(setCode);
  }

  return (
    <div className="w-full border border-line bg-panel transition focus-within:border-quiet">
      <div className="p-3 pb-2">
        <textarea
          data-tour="composer"
          aria-label="Code to fix"
          value={code}
          onChange={(e) => setCode(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
              e.preventDefault();
              if (canSend) onSubmit();
            }
            if (e.key === "Tab") {
              e.preventDefault();
              const t = e.currentTarget;
              const { selectionStart: s, selectionEnd: end } = t;
              setCode(code.slice(0, s) + "    " + code.slice(end));
              requestAnimationFrame(() => t.setSelectionRange(s + 4, s + 4));
            }
          }}
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            const f = e.dataTransfer.files?.[0];
            if (f) {
              e.preventDefault();
              onFile(f);
            }
          }}
          placeholder="Paste your broken code here…"
          spellCheck={false}
          rows={compact ? 4 : 6}
          className="max-h-[40vh] w-full resize-none bg-transparent px-1 py-1 font-mono text-[13px] leading-6 text-ink placeholder:font-sans placeholder:text-[15px] placeholder:text-dim focus:outline-none"
        />

        {showContext && (
          <input
            autoFocus
            value={context}
            onChange={(e) => setContext(e.target.value)}
            placeholder="What should this code do? Or paste the error message you got…"
            className="mb-2 w-full border border-line bg-ground px-3 py-2 text-sm text-body placeholder:text-dim focus:border-quiet focus:outline-none"
          />
        )}

        <div className="chrome flex items-center gap-1.5">
          <div className="relative">
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              aria-label="Language"
              data-tour="lang"
              className="chip appearance-none bg-ground py-[7px] pr-7"
            >
              {LANGUAGES.map((l) => (
                <option key={l} value={l} className="bg-ground">
                  {l === "auto" ? "auto-detect" : l}
                </option>
              ))}
            </select>
            <ChevronDownIcon width={12} height={12} className="pointer-events-none absolute top-1/2 right-2 -translate-y-1/2 text-quiet" />
          </div>
          <button
            type="button"
            onClick={() => setShowContext((v) => !v)}
            aria-pressed={showContext || !!context}
            title="Add context / error message"
            data-tour="context"
            className="chip flex items-center gap-1.5"
          >
            <MessageIcon width={13} height={13} /> context
          </button>
          <button type="button" data-tour="attach" onClick={() => fileRef.current?.click()} className="chip flex items-center gap-1.5">
            <PaperclipIcon width={13} height={13} /> file
          </button>
          <input
            ref={fileRef}
            type="file"
            hidden
            accept=".py,.js,.jsx,.ts,.tsx,.java,.c,.h,.cpp,.cc,.hpp,.cs,.go,.rs,.php,.rb,.sql,.txt"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) onFile(f);
              e.target.value = "";
            }}
          />

          <div className="ml-auto flex items-center gap-2">
            {code && (
              <button type="button" onClick={() => setCode("")} className="px-2 py-1 text-quiet hover:text-ink">
                clear
              </button>
            )}
            <SendButton disabled={!canSend} loading={loading} onClick={onSubmit} title="Fix code (Ctrl + Enter)" />
          </div>
        </div>
      </div>

      <div className="chrome flex items-center gap-1.5 border-t border-line px-3 py-2 text-[11px] text-quiet">
        <Kbd>ctrl</Kbd>+<Kbd>enter</Kbd>
        <span className="ml-1">to fix</span>
      </div>
    </div>
  );
}
