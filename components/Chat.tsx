"use client";

import { useEffect, useRef, useState } from "react";
import * as cherryBlossoms from "pixelfx/fx/weather/cherry-blossoms";
import * as shootingStars from "pixelfx/fx/weather/shooting-stars";
import { useChatState } from "@/lib/useChatState";
import type { Mode } from "@/lib/sessions";
import { DESKTOP_CHAT_TOUR } from "@/lib/tours";
import { FIX_CODE_ENABLED } from "@/lib/features";
import Tour, { TourButton } from "./Tour";
import AnswerView, { DraftAnswer } from "./AnswerView";
import CodeBlock from "./CodeBlock";
import Composer from "./Composer";
import DocComposer, { QUESTION_INPUT_ID } from "./DocComposer";
import DocOverview, { STUDY_BUTTONS } from "./DocOverview";
import StudyView from "./StudyView";
import WhatsAppLink from "./WhatsAppLink";
import FixResultView from "./FixResultView";
import DocketMark from "./DocketMark";
import DocViewer from "./DocViewer";
import PixelFx from "./PixelFx";
import Sidebar from "./Sidebar";
import { BugIcon, DownloadIcon, FileTextIcon, LoopIcon, MoonIcon, SearchIcon, SidebarIcon, SunIcon, XIcon, ZapIcon } from "./icons";

interface Card {
  icon: React.ReactNode;
  title: string;
  desc: string;
  code?: string;
  language?: string;
}

const EXAMPLES: Card[] = [
  {
    icon: <BugIcon width={18} height={18} />,
    title: "Syntax & runtime errors",
    desc: "Missing colons, off-by-one indexing and a type error in Python.",
    language: "python",
    code: `def calculate_average(numbers)
    total = 0
    for i in range(len(numbers) + 1):
        total += numbers[i]
    average = total / len(numbers)
    print("Average is: " + average)
    return averag

nums = [10, 20, 30]
calculate_average(nums`,
  },
  {
    icon: <LoopIcon width={18} height={18} />,
    title: "Sneaky logic bug",
    desc: "A mutable default argument and a wrong comparison in Python.",
    language: "python",
    code: `def add_item(item, cart=[]):
    cart.append(item)
    return cart

def is_adult(age):
    if age > 18:
        return True
    elif age = 18:
        return True

print(add_item("apple"))
print(add_item("banana"))
print(is_adult("20"))`,
  },
  {
    icon: <ZapIcon width={18} height={18} />,
    title: "Async JavaScript",
    desc: "Promises that are never awaited and a broken loop closure.",
    language: "javascript",
    code: `async function getUsers() {
  const res = fetch("https://api.example.com/users");
  const data = res.json();
  return data.users
}

for (var i = 0; i < 3; i++) {
  setTimeout(() => console.log(i), 100);
}

const users = getUsers();
console.log(users.length);`,
  },
];

const DOC_STEPS: Card[] = [
  { icon: <FileTextIcon width={18} height={18} />, title: "1 · Add documents", desc: "PDF, Word, text, photos, scanned PDFs or a link. Add up to five to compare them." },
  { icon: <SearchIcon width={18} height={18} />, title: "2 · Ask, type or talk", desc: "Follow-ups work, in your language. Or make flashcards, a quiz or a key-facts table." },
  { icon: <ZapIcon width={18} height={18} />, title: "3 · Answers stay grounded", desc: "Every answer must quote the document. If it isn't in there, you'll be told so." },
];

export default function Chat() {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [tourOpen, setTourOpen] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const chat = useChatState({ docOpenByDefault: () => window.innerWidth >= 1024 });
  const {
    sessions, activeId, setActiveId, active, messages, storageFull, newChat, deleteSession, exportChat,
    mode, theme, toggleTheme,
    code, setCode, context, setContext, language, setLanguage, submitFix, highlightFor,
    documents, uploadError, setQuestion, submitQuestion, draft,
    showDoc, setShowDoc, pages, highlights, focus, jumpTo, jumpToQuote, sourceOf,
    loading, loadingLabel,
  } = chat;

  // The sidebar starts closed on small screens.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time read of the window size
    if (window.innerWidth < 768) setSidebarOpen(false);
  }, []);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages.length, loading]);

  // Keep the newest text in view while an answer streams in.
  const draftLength = draft?.text.length ?? 0;
  useEffect(() => {
    const el = scrollRef.current;
    if (el && draftLength && el.scrollHeight - el.scrollTop - el.clientHeight < 160) el.scrollTop = el.scrollHeight;
  }, [draftLength]);

  const viewerOpen = mode === "doc" && documents.length > 0 && showDoc;
  const showDraft = !!draft && draft.sessionId === activeId;

  function askAbout(passage: string) {
    setQuestion(`About “${passage}”: `);
    requestAnimationFrame(() => {
      const el = window.document.getElementById(QUESTION_INPUT_ID) as HTMLTextAreaElement | null;
      el?.focus();
      el?.setSelectionRange(el.value.length, el.value.length);
    });
  }

  const composer =
    mode === "fix" ? (
      <Composer
        code={code}
        setCode={setCode}
        context={context}
        setContext={setContext}
        language={language}
        setLanguage={setLanguage}
        loading={loading}
        onSubmit={submitFix}
        compact={messages.length > 0}
      />
    ) : (
      <div className="space-y-2">
        <DocComposer chat={chat} />
        {uploadError && (
          <p className="chrome flex items-start gap-2 border border-bad/50 px-3 py-2 text-bad">
            <span className="flex-1">{uploadError}</span>
            <button onClick={() => chat.setUploadError(null)} aria-label="Dismiss" className="text-quiet hover:text-ink">
              <XIcon width={12} height={12} />
            </button>
          </p>
        )}
      </div>
    );

  return (
    <div data-theme={theme} className="flex h-dvh bg-ground text-ink">
      {sidebarOpen && (
        <>
          <div className="fixed inset-0 z-30 bg-black/70 md:hidden" onClick={() => setSidebarOpen(false)} />
          <div className="fixed inset-y-0 left-0 z-40 md:static">
            <Sidebar
              sessions={sessions}
              activeId={activeId}
              onSelect={(id) => {
                setActiveId(id);
                if (window.innerWidth < 768) setSidebarOpen(false);
              }}
              onNew={() => newChat()}
              onDelete={deleteSession}
              onCollapse={() => setSidebarOpen(false)}
              onShowExamples={!FIX_CODE_ENABLED ? undefined : () => {
                newChat("fix");
                if (window.innerWidth < 768) setSidebarOpen(false);
              }}
            />
          </div>
        </>
      )}

      <main className="relative flex min-w-0 flex-1 flex-col overflow-hidden">
        {/* Bar */}
        <div className="chrome flex items-center gap-2 border-b border-line px-4 py-2.5 sm:px-6">
          {!sidebarOpen && (
            <button onClick={() => setSidebarOpen(true)} title="Open sidebar" className="mr-1 p-1.5 text-quiet hover:text-ink">
              <SidebarIcon width={18} height={18} />
            </button>
          )}
          {/* Mode switch: only shown while fix-code mode is enabled (lib/features.ts). */}
          {FIX_CODE_ENABLED && (
            <div className="flex gap-1.5" role="group" aria-label="Mode" data-tour="modes">
              <button
                className="chip flex items-center gap-1.5"
                aria-pressed={mode === "fix"}
                onClick={() => mode !== "fix" && newChat("fix")}
              >
                <BugIcon width={13} height={13} /> fix code
              </button>
              <button
                className="chip flex items-center gap-1.5"
                aria-pressed={mode === "doc"}
                onClick={() => mode !== "doc" && newChat("doc")}
              >
                <FileTextIcon width={13} height={13} /> ask a document
              </button>
            </div>
          )}

          <div className="ml-auto flex items-center gap-1.5">
            {mode === "doc" && documents.length > 0 && (
              <button
                data-tour="doc-toggle"
                onClick={() => setShowDoc((v) => !v)}
                aria-pressed={showDoc}
                title={showDoc ? "Hide document" : "Show document"}
                className="chip flex items-center gap-1.5"
              >
                <FileTextIcon width={13} height={13} />{" "}
                <span className="hidden sm:inline">{documents.length > 1 ? `documents · ${documents.length}` : "document"}</span>
              </button>
            )}
            <WhatsAppLink className="chip hidden items-center gap-1.5 sm:flex" />
            <TourButton onClick={() => setTourOpen(true)} className="chip flex items-center" />
            <button
              data-tour="theme"
              onClick={toggleTheme}
              title={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
              aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
              className="chip flex items-center"
            >
              {theme === "dark" ? <SunIcon width={14} height={14} /> : <MoonIcon width={14} height={14} />}
            </button>
            {active && (
              <>
                <button onClick={exportChat} className="chip flex items-center gap-1.5">
                  <DownloadIcon width={13} height={13} /> <span className="hidden sm:inline">export</span>
                </button>
                <button onClick={() => newChat()} className="chip">
                  new chat
                </button>
              </>
            )}
          </div>
        </div>

        {storageFull && (
          <p className="chrome border-b border-warn/40 bg-warn/10 px-6 py-2 text-[11px] text-warn">
            your browser refused to save chats (storage is full or blocked). delete old chats to free space.
          </p>
        )}

        <div className="flex min-h-0 flex-1">
        {viewerOpen && (
          <div className="fixed inset-0 z-40 lg:static lg:z-auto lg:w-[46%] lg:max-w-[760px] lg:shrink-0 lg:border-r lg:border-line">
            <DocViewer
              documents={documents}
              active={chat.viewDoc}
              onSelectDoc={chat.setViewDoc}
              text={documents[chat.viewDoc]?.text ?? ""}
              pages={pages}
              highlights={highlights}
              focus={focus}
              onClose={() => setShowDoc(false)}
              onExplain={(p) => void submitQuestion(`Explain this passage in simple words: “${p}”`)}
              onAskAbout={askAbout}
            />
          </div>
        )}
        <div className="relative flex min-w-0 flex-1 flex-col">
        {messages.length === 0 ? (
          /* Hero */
          <div className="relative flex flex-1 flex-col items-center overflow-y-auto px-4 pb-8 sm:px-6">
            <div className="pointer-events-none absolute inset-x-0 top-0 h-[360px] overflow-hidden opacity-60 [mask-image:linear-gradient(to_bottom,black_40%,transparent)]">
              {theme === "dark" ? (
                <PixelFx effect={shootingStars} fill />
              ) : (
                <div className="flex justify-center">
                  {[3, 7].map((seed) => (
                    <PixelFx
                      key={seed}
                      effect={cherryBlossoms}
                      layer="front"
                      scale={3}
                      crop={[0, 40, 320, 140]}
                      className="shrink-0"
                      options={{ seed }}
                    />
                  ))}
                </div>
              )}
            </div>

            <div className="relative flex w-full max-w-[720px] flex-1 flex-col justify-center py-6">
              <div className="step-in mb-6 flex flex-col items-center text-center">
                <DocketMark scale={7} className="bob mb-6" label="Docket" />
                <h1 className="font-display text-[34px] leading-tight sm:text-[46px]">
                  {mode === "fix" ? "What code can I fix?" : documents.length > 1 ? "Ask your documents." : "Ask your document."}
                </h1>
                <p className="mt-2 max-w-[520px] text-[16px] text-quiet">
                  {mode === "fix"
                    ? "Paste broken code. You get every bug explained and a complete fixed version."
                    : "Upload a file, a photo or a link and ask questions. Answers come strictly from what it says, nothing else."}
                </p>
              </div>

              <div className="step-in" style={{ animationDelay: "60ms" }}>
                {composer}
              </div>

              {mode === "doc" && documents.length > 0 ? (
                <div className="mt-4">
                  <DocOverview
                    documents={documents}
                    onAsk={(q) => void submitQuestion(q)}
                    onStudy={(k) => void chat.runStudy(k)}
                    disabled={loading || chat.uploading}
                  />
                </div>
              ) : (
                <div className="mt-4 grid gap-2 sm:grid-cols-3" data-tour={mode === "fix" ? "examples" : undefined}>
                  {(mode === "fix" ? EXAMPLES : DOC_STEPS).map((ex, i) => {
                    const inner = (
                      <>
                        <div className="text-accent">{ex.icon}</div>
                        <div className="mt-5 text-sm font-medium text-ink">{ex.title}</div>
                        <div className="mt-1 text-xs leading-relaxed text-quiet">{ex.desc}</div>
                      </>
                    );
                    const cls =
                      "step-in flex flex-col items-start border border-line bg-panel p-4 text-left transition";
                    const { code: exCode, language: exLang } = ex;
                    return exCode ? (
                      <button
                        key={ex.title}
                        onClick={() => {
                          setCode(exCode);
                          setLanguage(exLang ?? "auto");
                        }}
                        style={{ animationDelay: `${120 + i * 60}ms` }}
                        className={`${cls} hover:border-quiet`}
                      >
                        {inner}
                      </button>
                    ) : (
                      <div key={ex.title} style={{ animationDelay: `${120 + i * 60}ms` }} className={cls}>
                        {inner}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <p className="chrome relative text-[11px] text-dim">
              {mode === "fix"
                ? "answers are generated by an llm and may contain mistakes. always test the fixed code."
                : "the model is told to use only your documents, and answers without a matching quote are withheld."}
            </p>
          </div>
        ) : (
          /* Conversation */
          <>
            <div ref={scrollRef} className="flex-1 overflow-y-auto">
              <div className="mx-auto max-w-[840px] space-y-8 px-4 py-6 sm:px-6">
                {messages.map((m) => {
                  if (m.role === "user") {
                    return (
                      <div key={m.id} className="step-in ml-auto max-w-[92%] space-y-2">
                        {m.context && (
                          <p className="ml-auto w-fit border border-line bg-stage px-4 py-2.5 text-sm text-body">
                            {m.context}
                          </p>
                        )}
                        <CodeBlock
                          code={m.code}
                          language={m.language === "auto" ? undefined : m.language}
                          title="your code"
                          highlightLines={highlightFor.get(m.id)}
                        />
                      </div>
                    );
                  }
                  if (m.role === "question") {
                    return (
                      <p
                        key={m.id}
                        className={`step-in ml-auto w-fit max-w-[85%] border border-line bg-stage px-4 py-2.5 whitespace-pre-wrap text-body ${m.study ? "chrome text-[12px]" : ""}`}
                      >
                        {m.study ? `make ${m.text.toLowerCase()} from the ${documents.length > 1 ? "documents" : "document"}` : m.text}
                      </p>
                    );
                  }
                  if (m.role === "error") {
                    return (
                      <div key={m.id} className="step-in chrome border border-bad/50 bg-bad/10 px-4 py-3 leading-relaxed text-bad">
                        {m.text}
                      </div>
                    );
                  }
                  return (
                    <div key={m.id} className="step-in flex gap-3">
                      <DocketMark scale={2} className={`shrink-0 ${showDraft && draft.replaceId === m.id ? "bob" : ""}`} />
                      <div className="min-w-0 flex-1">
                        {m.role === "assistant" ? (
                          <FixResultView result={m.result} />
                        ) : m.role === "study" ? (
                          <StudyView result={m.result} onJump={(q, d) => jumpToQuote(q, d)} />
                        ) : showDraft && draft.replaceId === m.id ? (
                          <DraftAnswer text={draft.text} label="writing a new answer" />
                        ) : (
                          <AnswerView
                            result={m.result}
                            sources={m.result.quotes.map((q) => sourceOf(q.text, q.doc))}
                            onJump={(i) => jumpTo(m.id, i)}
                            feedback={m.feedback}
                            onFeedback={(v) => chat.setFeedback(m.id, v)}
                            onRegenerate={loading ? undefined : () => void chat.regenerate(m.id)}
                          />
                        )}
                      </div>
                    </div>
                  );
                })}

                {loading && !(showDraft && draft.replaceId) && (
                  <div className="step-in flex gap-3">
                    <DocketMark scale={2} className="bob shrink-0" />
                    <div className="min-w-0 flex-1 pt-0.5">
                      {showDraft ? (
                        <DraftAnswer text={draft.text} label={loadingLabel ?? "reading the document"} />
                      ) : (
                        <span className="chrome cursor-blink text-quiet">{loadingLabel ?? "working"}</span>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="border-t border-line px-4 pt-3 pb-4 sm:px-6">
              <div className="mx-auto max-w-[840px] space-y-2">
                {mode === "doc" && documents.length > 0 && (
                  <div className="chrome flex flex-wrap items-center gap-1.5 text-[11px] text-quiet" data-tour="study">
                    <span>study:</span>
                    {STUDY_BUTTONS.map(({ kind, label, Icon }) => (
                      <button
                        key={kind}
                        type="button"
                        disabled={loading || chat.uploading}
                        onClick={() => void chat.runStudy(kind)}
                        className="chip flex items-center gap-1.5"
                      >
                        <Icon width={12} height={12} /> {label}
                      </button>
                    ))}
                  </div>
                )}
                {composer}
              </div>
            </div>
          </>
        )}
        </div>
        </div>
      </main>
      <Tour
        steps={DESKTOP_CHAT_TOUR}
        open={tourOpen}
        onClose={() => setTourOpen(false)}
        storageKey="docket.tour.desktop-chat"
        onAutoStart={() => setTourOpen(true)}
        // the sidebar holds some steps' buttons, so open it; switch modes only when no chat is open
        onAction={(a) => {
          setSidebarOpen(true);
          if (!active && a.startsWith("mode:") && mode !== a.slice(5)) newChat(a.slice(5) as Mode);
        }}
      />
    </div>
  );
}
