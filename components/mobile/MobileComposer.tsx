"use client";

import { useRef, useState } from "react";
import { DOC_ACCEPT, LanguageSelect, MicButton, UrlImport } from "../DocComposer";
import { LANGUAGES } from "../Composer";
import { ArrowUpIcon, CameraIcon, ChevronDownIcon, FileTextIcon, MessageIcon, PaperclipIcon, PlusIcon } from "../icons";
import type { ChatState } from "@/lib/useChatState";
import { CODE_FILE_ACCEPT, loadCodeFile } from "@/lib/codeFile";

// Inputs use 16px text: anything smaller makes iOS Safari zoom the page on focus.
// Every control is at least 44x44. Sending is a button, never Enter, since the
// on-screen keyboard's return key is for new lines.

function SendButton({ disabled, loading, onClick, label }: { disabled: boolean; loading: boolean; onClick: () => void; label: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      data-tour="m-send"
      className="flex h-11 w-11 shrink-0 items-center justify-center bg-ink text-ground transition-opacity active:opacity-70 disabled:opacity-30"
    >
      {loading ? <span className="h-4 w-4 animate-spin border-2 border-ground/30 border-t-ground motion-reduce:animate-none" /> : <ArrowUpIcon width={18} height={18} />}
    </button>
  );
}

export const MOBILE_QUESTION_ID = "m-question";

export default function MobileComposer({ chat }: { chat: ChatState }) {
  const fileRef = useRef<HTMLInputElement>(null);
  const cameraRef = useRef<HTMLInputElement>(null);
  const [showMore, setShowMore] = useState(false);
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const [showContext, setShowContext] = useState(false);
  const [reading, setReading] = useState(false);
  const [fileError, setFileError] = useState<string | null>(null);

  // Code files are read here; Word documents go through the server for their text.
  async function onCodeFile(file: File) {
    setReading(true);
    setFileError(null);
    try {
      const { code, language } = await loadCodeFile(file);
      chat.setCode(code);
      if (language) chat.setLanguage(language);
    } catch (err) {
      setFileError((err as Error).message);
    } finally {
      setReading(false);
    }
  }

  if (chat.mode === "doc") {
    const docInput = (
      <>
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
        <input
          ref={cameraRef}
          type="file"
          hidden
          accept="image/*"
          capture="environment"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) void chat.attachDocument(f);
            e.target.value = "";
          }}
        />
      </>
    );

    if (chat.documents.length === 0) {
      return (
        <div className="space-y-2">
          <div className="flex gap-2">
            <button
              type="button"
              data-tour="m-upload"
              onClick={() => fileRef.current?.click()}
              disabled={chat.uploading}
              className="flex min-h-[56px] flex-1 items-center justify-center gap-3 border border-dashed border-quiet bg-panel px-4 text-[16px] font-medium text-ink active:bg-ink/5 disabled:opacity-60"
            >
              <FileTextIcon width={20} height={20} className="shrink-0 text-accent" />
              {chat.uploading ? <span className="cursor-blink text-[15px]">{chat.uploadStatus ?? "Reading document"}</span> : "Choose a document"}
            </button>
            <button
              type="button"
              onClick={() => cameraRef.current?.click()}
              disabled={chat.uploading}
              aria-label="Take a photo of a page"
              data-tour="m-camera"
              className="flex min-h-[56px] w-[56px] shrink-0 items-center justify-center border border-dashed border-quiet bg-panel text-ink active:bg-ink/5 disabled:opacity-60"
            >
              <CameraIcon width={22} height={22} />
            </button>
          </div>
          <UrlImport onImport={chat.attachUrl} busy={chat.uploading} touch />
          <p className="chrome text-center text-[12px] text-quiet">PDF · DOCX · TXT · MD · photos · scanned PDFs · up to 15 MB</p>
          {docInput}
        </div>
      );
    }

    const canSend = chat.question.trim().length > 0 && !chat.loading && !chat.uploading;
    return (
      <div className="space-y-2">
        {(showMore || chat.uploading) && (
          <div className="space-y-2">
            {chat.uploading ? (
              <p className="chrome cursor-blink text-[13px] text-quiet">{chat.uploadStatus ?? "Reading"}</p>
            ) : (
              <>
                <div className="flex gap-2">
                  {chat.canAddDocument && (
                    <>
                      <button type="button" onClick={() => fileRef.current?.click()} className="chip flex min-h-11 flex-1 items-center justify-center gap-1.5">
                        <PlusIcon width={14} height={14} /> Add document
                      </button>
                      <button type="button" onClick={() => cameraRef.current?.click()} aria-label="Add a photo of a page" className="chip flex min-h-11 w-11 items-center justify-center">
                        <CameraIcon width={16} height={16} />
                      </button>
                    </>
                  )}
                  <LanguageSelect value={chat.answerLang} onChange={chat.setAnswerLang} touch />
                </div>
                {chat.canAddDocument && <UrlImport onImport={chat.attachUrl} busy={chat.uploading} touch onDone={() => setShowMore(false)} />}
              </>
            )}
          </div>
        )}
        {voiceError && (
          <p role="alert" className="text-[14px] text-bad">
            {voiceError}
          </p>
        )}
        <div className="flex items-end gap-2">
          <button
            type="button"
            onClick={() => setShowMore((v) => !v)}
            aria-expanded={showMore}
            aria-label="Add documents and answer language"
            data-tour="m-more"
            className={`flex h-11 w-11 shrink-0 items-center justify-center border active:bg-ink/10 ${showMore ? "border-accent text-accent" : "border-line text-quiet"}`}
          >
            <PlusIcon width={18} height={18} />
          </button>
          <label className="sr-only" htmlFor={MOBILE_QUESTION_ID}>Your question</label>
          <textarea
            id={MOBILE_QUESTION_ID}
            data-tour="m-question"
            value={chat.question}
            onChange={(e) => chat.setQuestion(e.target.value)}
            placeholder={chat.documents.length > 1 ? "Ask or compare…" : "Ask about the document…"}
            rows={1}
            enterKeyHint="send"
            className="max-h-[30dvh] min-h-[44px] min-w-0 flex-1 resize-none border border-line bg-panel px-3 py-[10px] text-[16px] leading-6 text-ink placeholder:text-dim focus:border-quiet focus:outline-none"
            style={{ fieldSizing: "content" } as React.CSSProperties}
          />
          {chat.question.trim() ? (
            <SendButton disabled={!canSend} loading={chat.loading} onClick={() => void chat.submitQuestion()} label="Ask" />
          ) : (
            <MicButton onText={(t) => chat.setQuestion(t)} onError={setVoiceError} touch />
          )}
        </div>
        {docInput}
      </div>
    );
  }

  // fix mode
  const canSend = chat.code.trim().length > 0 && !chat.loading && !reading;
  return (
    <div className="space-y-2">
      {fileError && (
        <p role="alert" className="border border-bad/50 bg-bad/10 px-3 py-2 text-[15px] text-bad">
          {fileError}
        </p>
      )}
      {showContext && (
        <>
          <label className="sr-only" htmlFor="m-context">What should the code do, or the error you got</label>
          <input
            id="m-context"
            value={chat.context}
            onChange={(e) => chat.setContext(e.target.value)}
            placeholder="What should it do? Or paste the error…"
            className="h-11 w-full border border-line bg-panel px-3 text-[16px] text-ink placeholder:text-dim focus:border-quiet focus:outline-none"
          />
        </>
      )}
      <label className="sr-only" htmlFor="m-code">Code to fix</label>
      <textarea
        id="m-code"
        data-tour="m-code"
        value={chat.code}
        onChange={(e) => chat.setCode(e.target.value)}
        placeholder={reading ? "Reading file…" : "Paste your broken code…"}
        rows={3}
        spellCheck={false}
        autoCapitalize="off"
        autoCorrect="off"
        className="max-h-[35dvh] w-full resize-none border border-line bg-panel px-3 py-2.5 font-mono text-[16px] leading-6 text-ink placeholder:font-sans placeholder:text-dim focus:border-quiet focus:outline-none"
      />
      <div className="flex items-center gap-2">
        <div className="relative">
          <label className="sr-only" htmlFor="m-lang">Language</label>
          <select
            id="m-lang"
            data-tour="m-lang"
            value={chat.language}
            onChange={(e) => chat.setLanguage(e.target.value)}
            className="chrome h-11 appearance-none border border-line bg-panel pr-8 pl-3 text-ink"
            // set inline: the .chrome class would otherwise force 12px, and iOS zooms into fields under 16px
            style={{ fontSize: 16 }}
          >
            {LANGUAGES.map((l) => (
              <option key={l} value={l}>
                {l === "auto" ? "auto-detect" : l}
              </option>
            ))}
          </select>
          <ChevronDownIcon width={12} height={12} className="pointer-events-none absolute top-1/2 right-2.5 -translate-y-1/2 text-quiet" />
        </div>
        <button
          type="button"
          onClick={() => setShowContext((v) => !v)}
          aria-pressed={showContext || !!chat.context}
          aria-label="Add context or an error message"
          className={`flex h-11 w-11 items-center justify-center border active:bg-ink/10 ${
            showContext || chat.context ? "border-accent text-accent" : "border-line text-quiet"
          }`}
        >
          <MessageIcon width={18} height={18} />
        </button>
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          aria-label="Load code from a file or Word document"
          disabled={reading}
          className="flex h-11 w-11 items-center justify-center border border-line text-quiet active:bg-ink/10 disabled:opacity-40"
        >
          <PaperclipIcon width={18} height={18} />
        </button>
        <input
          ref={fileRef}
          type="file"
          hidden
          accept={CODE_FILE_ACCEPT}
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) onCodeFile(f);
            e.target.value = "";
          }}
        />
        <div className="ml-auto">
          <SendButton disabled={!canSend} loading={chat.loading} onClick={chat.submitFix} label="Fix code" />
        </div>
      </div>
    </div>
  );
}
