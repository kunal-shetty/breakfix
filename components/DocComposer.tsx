"use client";

import { useRef, useState } from "react";
import type { SessionDocument } from "@/lib/sessions";
import { Kbd, SendButton } from "./Composer";
import { FileTextIcon, PaperclipIcon, XIcon } from "./icons";

export const DOC_ACCEPT = ".pdf,.docx,.txt,.md,.markdown";

interface Props {
  document: SessionDocument | null;
  /** Only before the first question: a chat is tied to one document. */
  canChangeDocument: boolean;
  uploading: boolean;
  onAttach: (file: File) => void;
  onRemove: () => void;
  question: string;
  setQuestion: (v: string) => void;
  loading: boolean;
  onSubmit: () => void;
}

export default function DocComposer({
  document, canChangeDocument, uploading, onAttach, onRemove, question, setQuestion, loading, onSubmit,
}: Props) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const canSend = !!document && question.trim().length > 0 && !loading;

  const picker = (
    <input
      ref={fileRef}
      type="file"
      hidden
      accept={DOC_ACCEPT}
      onChange={(e) => {
        const f = e.target.files?.[0];
        if (f) onAttach(f);
        e.target.value = "";
      }}
    />
  );

  if (!document) {
    return (
      <button
        type="button"
        data-tour="doc-drop"
        onClick={() => fileRef.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          const f = e.dataTransfer.files?.[0];
          if (f) onAttach(f);
        }}
        disabled={uploading}
        className={`flex w-full flex-col items-center gap-3 border border-dashed px-6 py-10 text-center transition ${
          dragging ? "border-accent bg-accent/5" : "border-line bg-panel hover:border-quiet"
        }`}
      >
        <FileTextIcon width={28} height={28} className="text-accent" />
        <span className="font-display text-xl text-ink">
          {uploading ? <span className="cursor-blink">reading document</span> : "Drop a document here"}
        </span>
        <span className="chrome text-[11px] text-quiet">or click to choose · pdf · docx · txt · md · up to 15 MB</span>
        {picker}
      </button>
    );
  }

  return (
    <div className="w-full border border-line bg-panel transition focus-within:border-quiet">
      <div className="chrome flex items-center gap-2 border-b border-line px-3 py-2">
        <FileTextIcon width={14} height={14} className="shrink-0 text-accent" />
        <span className="truncate text-ink" title={document.name}>{document.name}</span>
        <span className="shrink-0 text-[11px] text-quiet">
          {Math.round(document.text.length / 1000)}k chars{document.truncated ? " · truncated" : ""}
        </span>
        {canChangeDocument && (
          <button type="button" onClick={onRemove} title="Remove document" className="ml-auto p-1 text-quiet hover:text-ink">
            <XIcon width={13} height={13} />
          </button>
        )}
      </div>
      <div className="p-3 pb-2">
        <textarea
          autoFocus
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              if (canSend) onSubmit();
            }
          }}
          placeholder={`Ask something about ${document.name}…`}
          rows={2}
          className="max-h-[30vh] w-full resize-none bg-transparent px-1 py-1 text-[15px] text-ink placeholder:text-dim focus:outline-none"
        />
        <div className="chrome flex items-center gap-1.5 text-[11px] text-quiet">
          <Kbd>enter</Kbd> to ask · <Kbd>shift</Kbd>+<Kbd>enter</Kbd> new line
          {canChangeDocument && (
            <button type="button" onClick={() => fileRef.current?.click()} className="chip ml-2 flex items-center gap-1.5 text-ink">
              <PaperclipIcon width={13} height={13} /> swap
            </button>
          )}
          {picker}
          <div className="ml-auto">
            <SendButton disabled={!canSend} loading={loading} onClick={onSubmit} title="Ask (Enter)" />
          </div>
        </div>
      </div>
    </div>
  );
}
