"use client";

import { useEffect, useRef, useState } from "react";
import type { ChatState } from "@/lib/useChatState";
import { ANSWER_LANGUAGES, MAX_DOCUMENTS } from "@/lib/aiConfig";
import { useVoice } from "@/lib/useVoice";
import { Kbd, SendButton } from "./Composer";
import { ChevronDownIcon, FileTextIcon, GlobeIcon, LinkIcon, MicIcon, PlusIcon, StopIcon, XIcon } from "./icons";

export const DOC_ACCEPT = ".pdf,.docx,.txt,.md,.markdown,.jpg,.jpeg,.png,.webp";
export const QUESTION_INPUT_ID = "doc-question";

/** Which language answers are written in. */
export function LanguageSelect({ value, onChange, touch }: { value: string; onChange: (v: string) => void; touch?: boolean }) {
  return (
    <label className={`chrome relative flex items-center gap-1 border border-line text-quiet focus-within:border-quiet ${touch ? "h-11 pl-2.5" : "pl-2"}`} title="Language of the answers">
      <GlobeIcon width={13} height={13} className="shrink-0" />
      <span className="sr-only">Answer language</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={`appearance-none bg-transparent pr-6 pl-1 text-ink focus:outline-none ${touch ? "h-11" : "py-1 text-[11px]"}`}
        style={touch ? { fontSize: 16 } : undefined}
      >
        {ANSWER_LANGUAGES.map((l) => (
          <option key={l} value={l}>
            {l === "auto" ? "same as question" : l}
          </option>
        ))}
      </select>
      <ChevronDownIcon width={11} height={11} className="pointer-events-none absolute right-1.5" />
    </label>
  );
}

/** Paste a link to a web page or file to import it. */
export function UrlImport({ onImport, busy, touch, onDone }: { onImport: (url: string) => Promise<boolean>; busy: boolean; touch?: boolean; onDone?: () => void }) {
  const [url, setUrl] = useState("");
  const submit = async () => {
    if (!url.trim() || busy) return;
    if (await onImport(url)) {
      setUrl("");
      onDone?.();
    }
  };
  return (
    <form
      className={`flex w-full items-center gap-2 border border-line bg-panel px-3 focus-within:border-quiet ${touch ? "min-h-12" : "py-1.5"}`}
      onSubmit={(e) => {
        e.preventDefault();
        void submit();
      }}
    >
      <LinkIcon width={15} height={15} className="shrink-0 text-quiet" />
      <label className="sr-only" htmlFor={touch ? "m-url" : "doc-url"}>Link to a web page or file</label>
      <input
        id={touch ? "m-url" : "doc-url"}
        type="url"
        inputMode="url"
        value={url}
        onChange={(e) => setUrl(e.target.value)}
        placeholder="or paste a link to a web page or PDF…"
        className={`min-w-0 flex-1 bg-transparent text-ink placeholder:text-dim focus:outline-none ${touch ? "text-[16px]" : "text-[14px]"}`}
      />
      <button type="submit" disabled={!url.trim() || busy} className={`chip shrink-0 ${touch ? "min-h-10" : ""}`}>
        import
      </button>
    </form>
  );
}

/** The mic button: tap to record a question, tap again to stop. */
export function MicButton({ onText, touch, onError }: { onText: (t: string) => void; touch?: boolean; onError?: (e: string | null) => void }) {
  const voice = useVoice((t) => {
    onError?.(null);
    onText(t);
  });
  const error = voice.error;
  useEffect(() => {
    if (error) onError?.(error);
    // onError is a state setter from the parent
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [error]);
  if (!voice.supported) return null;
  const recording = voice.state === "recording";
  return (
    <button
      type="button"
      onClick={voice.toggle}
      disabled={voice.state === "transcribing"}
      aria-pressed={recording}
      aria-label={recording ? "Stop recording" : "Ask with your voice"}
      title={recording ? "Stop and transcribe" : "Ask with your voice"}
      data-tour="mic"
      className={
        touch
          ? `flex h-11 w-11 shrink-0 items-center justify-center border ${recording ? "border-bad bg-bad/10 text-bad" : "border-line text-quiet"} active:bg-ink/10 disabled:opacity-50`
          : `chip flex items-center gap-1.5 ${recording ? "text-bad" : "text-ink"}`
      }
    >
      {voice.state === "transcribing" ? (
        <span className={`cursor-blink ${touch ? "sr-only" : ""}`}>listening</span>
      ) : recording ? (
        <>
          <StopIcon width={touch ? 16 : 13} height={touch ? 16 : 13} />
          {!touch && <span>0:{String(voice.seconds).padStart(2, "0")}</span>}
        </>
      ) : (
        <>
          <MicIcon width={touch ? 18 : 13} height={touch ? 18 : 13} />
          {!touch && <span>voice</span>}
        </>
      )}
    </button>
  );
}

export default function DocComposer({ chat }: { chat: ChatState }) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [showUrl, setShowUrl] = useState(false);
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const { documents, uploading, loading } = chat;
  const canSend = documents.length > 0 && chat.question.trim().length > 0 && !loading && !uploading;
  const canRemove = !chat.active;

  const picker = (
    <input
      ref={fileRef}
      type="file"
      hidden
      accept={DOC_ACCEPT}
      onChange={(e) => {
        const f = e.target.files?.[0];
        if (f) void chat.attachDocument(f);
        e.target.value = "";
      }}
    />
  );

  const dropProps = {
    onDragOver: (e: React.DragEvent) => {
      e.preventDefault();
      setDragging(true);
    },
    onDragLeave: () => setDragging(false),
    onDrop: (e: React.DragEvent) => {
      e.preventDefault();
      setDragging(false);
      const f = e.dataTransfer.files?.[0];
      if (f) void chat.attachDocument(f);
    },
  };

  if (documents.length === 0) {
    return (
      <div className="space-y-2">
        <button
          type="button"
          data-tour="doc-drop"
          onClick={() => fileRef.current?.click()}
          {...dropProps}
          disabled={uploading}
          className={`flex w-full flex-col items-center gap-3 border border-dashed px-6 py-10 text-center transition ${
            dragging ? "border-accent bg-accent/5" : "border-line bg-panel hover:border-quiet"
          }`}
        >
          <FileTextIcon width={28} height={28} className="text-accent" />
          <span className="font-display text-xl text-ink">
            {uploading ? <span className="cursor-blink">{chat.uploadStatus ?? "reading document"}</span> : "Drop a document here"}
          </span>
          <span className="chrome text-[11px] text-quiet">
            or click to choose · pdf · docx · txt · md · photos · scanned pdfs too · up to 15 MB
          </span>
          {picker}
        </button>
        <div data-tour="doc-url">
          <UrlImport onImport={chat.attachUrl} busy={uploading} />
        </div>
      </div>
    );
  }

  return (
    <div className={`w-full border bg-panel transition focus-within:border-quiet ${dragging ? "border-accent" : "border-line"}`} {...dropProps}>
      <div className="chrome flex flex-wrap items-center gap-1.5 border-b border-line px-3 py-2" data-tour="doc-list">
        {documents.map((d, i) => (
          <span key={d.id ?? i} className="flex max-w-[260px] items-center gap-1.5 border border-line px-2 py-0.5">
            <FileTextIcon width={13} height={13} className="shrink-0 text-accent" />
            <button type="button" onClick={() => { chat.setViewDoc(i); chat.setShowDoc(true); }} className="truncate text-ink hover:underline" title={`${d.name} · ${Math.round(d.text.length / 1000)}k chars${d.truncated ? " · truncated" : ""}${d.ocr ? " · read with OCR" : ""}`}>
              {d.name}
            </button>
            {canRemove && (
              <button type="button" onClick={() => chat.removePendingDoc(i)} title="Remove document" aria-label={`Remove ${d.name}`} className="p-0.5 text-quiet hover:text-ink">
                <XIcon width={12} height={12} />
              </button>
            )}
          </span>
        ))}
        {uploading && <span className="cursor-blink text-[11px] text-quiet">{chat.uploadStatus ?? "reading"}</span>}
        {chat.canAddDocument && !uploading && (
          <>
            <button type="button" onClick={() => fileRef.current?.click()} className="chip flex items-center gap-1 text-ink" title={`Add another document (up to ${MAX_DOCUMENTS}) to ask across them or compare them`} data-tour="doc-add">
              <PlusIcon width={12} height={12} /> add
            </button>
            <button type="button" onClick={() => setShowUrl((v) => !v)} aria-pressed={showUrl} className="chip flex items-center gap-1" title="Import from a link">
              <LinkIcon width={12} height={12} /> link
            </button>
          </>
        )}
        <div className="ml-auto" data-tour="answer-lang">
          <LanguageSelect value={chat.answerLang} onChange={chat.setAnswerLang} />
        </div>
      </div>
      {showUrl && (
        <div className="border-b border-line p-2">
          <UrlImport onImport={chat.attachUrl} busy={uploading} onDone={() => setShowUrl(false)} />
        </div>
      )}
      <div className="p-3 pb-2">
        <textarea
          id={QUESTION_INPUT_ID}
          autoFocus
          value={chat.question}
          onChange={(e) => chat.setQuestion(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              if (canSend) void chat.submitQuestion();
            }
          }}
          placeholder={documents.length > 1 ? "Ask about your documents, or compare them…" : `Ask something about ${documents[0].name}…`}
          rows={2}
          className="max-h-[30vh] w-full resize-none bg-transparent px-1 py-1 text-[15px] text-ink placeholder:text-dim focus:outline-none"
        />
        {voiceError && <p className="chrome mb-1 text-[11px] text-bad">{voiceError}</p>}
        <div className="chrome flex items-center gap-1.5 text-[11px] text-quiet">
          <MicButton onText={(t) => chat.setQuestion((q) => (q.trim() ? `${q.trim()} ${t}` : t))} onError={setVoiceError} />
          <span className="ml-1 hidden sm:inline">
            <Kbd>enter</Kbd> to ask · <Kbd>shift</Kbd>+<Kbd>enter</Kbd> new line
          </span>
          {!chat.canAddDocument && documents.length >= MAX_DOCUMENTS && <span className="ml-2">· {MAX_DOCUMENTS} documents max</span>}
          {picker}
          <div className="ml-auto">
            <SendButton disabled={!canSend} loading={loading} onClick={() => void chat.submitQuestion()} title="Ask (Enter)" />
          </div>
        </div>
      </div>
    </div>
  );
}
