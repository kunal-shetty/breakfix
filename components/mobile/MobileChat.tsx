"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { groupByDate, modeOf, sessionMatches, type Mode } from "@/lib/sessions";
import { useChatState } from "@/lib/useChatState";
import AnswerView, { DraftAnswer } from "../AnswerView";
import CodeBlock from "../CodeBlock";
import DocketMark from "../DocketMark";
import DocOverview, { STUDY_BUTTONS } from "../DocOverview";
import DocViewer from "../DocViewer";
import FixResultView from "../FixResultView";
import StudyView from "../StudyView";
import WhatsAppLink from "../WhatsAppLink";
import { BugIcon, ClockIcon, FileTextIcon, MoonIcon, PlusIcon, SearchIcon, SunIcon, TrashIcon, XIcon } from "../icons";
import BottomSheet from "./BottomSheet";
import MobileComposer, { MOBILE_QUESTION_ID } from "./MobileComposer";
import Tour, { TourButton } from "../Tour";
import { MOBILE_CHAT_TOUR } from "@/lib/tours";
import { FIX_CODE_ENABLED } from "@/lib/features";

const EXAMPLES = [
  {
    title: "Syntax & runtime errors",
    language: "python",
    code: `def calculate_average(numbers)
    total = 0
    for i in range(len(numbers) + 1):
        total += numbers[i]
    return total / len(numbers)

print(calculate_average([10, 20, 30])`,
  },
  {
    title: "Sneaky logic bug",
    language: "python",
    code: `def add_item(item, cart=[]):
    cart.append(item)
    return cart

def is_adult(age):
    if age > 18:
        return True`,
  },
];

const ICON_BTN = "flex h-11 w-11 shrink-0 items-center justify-center text-ink active:bg-ink/10";

export default function MobileChat() {
  const chat = useChatState({ docOpenByDefault: () => false });
  const [historyOpen, setHistoryOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [tourOpen, setTourOpen] = useState(false);
  const scrollRef = useRef<HTMLElement>(null);
  const { messages, loading, mode, documents, draft } = chat;
  const showDraft = !!draft && draft.sessionId === chat.activeId;

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages.length, loading]);

  // Keep the newest text in view while an answer streams in.
  const draftLength = draft?.text.length ?? 0;
  useEffect(() => {
    const el = scrollRef.current;
    if (el && draftLength && el.scrollHeight - el.scrollTop - el.clientHeight < 160) el.scrollTop = el.scrollHeight;
  }, [draftLength]);

  const groups = useMemo(() => {
    const q = query.trim().toLowerCase();
    return groupByDate(q ? chat.sessions.filter((s) => sessionMatches(s, q)) : chat.sessions);
  }, [chat.sessions, query]);

  function askAbout(passage: string) {
    chat.setShowDoc(false);
    chat.setQuestion(`About “${passage}”: `);
    setTimeout(() => window.document.getElementById(MOBILE_QUESTION_ID)?.focus(), 250);
  }

  return (
    <div data-theme={chat.theme} className="flex h-dvh flex-col bg-ground text-ink">
      {/* ── App bar ── */}
      <header className="shrink-0 border-b border-line bg-ground pt-[env(safe-area-inset-top)]">
        <div className="flex h-14 items-center gap-1 px-1">
          <button className={ICON_BTN} aria-label="Chat history" data-tour="m-history" onClick={() => setHistoryOpen(true)}>
            <ClockIcon width={20} height={20} />
          </button>
          <div className="flex min-h-11 min-w-0 flex-1 items-center gap-2 px-1">
            <DocketMark scale={1} />
            <span className="font-display truncate text-[20px]">{chat.active ? chat.active.title : "Docket"}</span>
          </div>
          <TourButton onClick={() => setTourOpen(true)} className={ICON_BTN} />
          <button
            className={ICON_BTN}
            data-tour="m-theme"
            aria-label={chat.theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
            onClick={chat.toggleTheme}
          >
            {chat.theme === "dark" ? <SunIcon width={20} height={20} /> : <MoonIcon width={20} height={20} />}
          </button>
          <button className={ICON_BTN} aria-label="New chat" data-tour="m-new" onClick={() => chat.newChat()}>
            <PlusIcon width={20} height={20} />
          </button>
        </div>

        {/* mode switch: a segmented control, only shown while fix-code mode is enabled (lib/features.ts) */}
        {FIX_CODE_ENABLED && (
          <div className="grid grid-cols-2 gap-1 px-3 pb-3" role="group" aria-label="Mode" data-tour="m-modes">
            {(
              [
                { m: "fix", label: "Fix code", Icon: BugIcon },
                { m: "doc", label: "Ask a document", Icon: FileTextIcon },
              ] as const
            ).map(({ m, label, Icon }) => (
              <button
                key={m}
                aria-pressed={mode === m}
                onClick={() => mode !== m && chat.newChat(m)}
                className={`chrome flex h-11 items-center justify-center gap-2 border text-[13px] transition-colors ${
                  mode === m ? "border-ink bg-ink text-ground" : "border-line text-ink active:bg-ink/10"
                }`}
              >
                <Icon width={15} height={15} /> {label}
              </button>
            ))}
          </div>
        )}

        {mode === "doc" && documents.length > 0 && (
          <div className="flex items-center gap-2 border-t border-line py-1 pr-1 pl-3">
            <div className="flex min-w-0 flex-1 gap-1.5 overflow-x-auto py-1">
              {documents.map((d, i) => (
                <span key={d.id ?? i} className="chrome flex h-9 max-w-[220px] shrink-0 items-center gap-1.5 border border-line pl-2 text-[13px]">
                  <FileTextIcon width={14} height={14} className="shrink-0 text-accent" />
                  <button
                    className="truncate"
                    onClick={() => {
                      chat.setViewDoc(i);
                      chat.setShowDoc(true);
                    }}
                  >
                    {d.name}
                  </button>
                  {!chat.active ? (
                    <button className="flex h-9 w-9 shrink-0 items-center justify-center text-quiet active:text-bad" aria-label={`Remove ${d.name}`} onClick={() => chat.removePendingDoc(i)}>
                      <XIcon width={14} height={14} />
                    </button>
                  ) : (
                    <span className="w-2" />
                  )}
                </span>
              ))}
            </div>
            <button
              data-tour="m-view-doc"
              className="chrome h-11 shrink-0 border border-line px-4 text-[13px] active:bg-ink/10"
              onClick={() => chat.setShowDoc(true)}
            >
              View
            </button>
          </div>
        )}
      </header>

      {chat.storageFull && (
        <p className="chrome shrink-0 border-b border-warn/40 bg-warn/10 px-4 py-2 text-[12px] text-warn">
          Your phone refused to save chats (storage full). Delete old chats from history.
        </p>
      )}

      {/* ── Messages ── */}
      <main ref={scrollRef} className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-5">
        {messages.length === 0 ? (
          mode === "doc" && documents.length > 0 ? (
            <div className="flex min-h-full flex-col justify-end pb-2">
              <DocOverview
                documents={documents}
                onAsk={(q) => void chat.submitQuestion(q)}
                onStudy={(k) => void chat.runStudy(k)}
                disabled={loading || chat.uploading}
                touch
              />
            </div>
          ) : (
            <div className="flex min-h-full flex-col items-center justify-center pb-6 text-center">
              <DocketMark scale={5} className="bob mb-5" />
              <h1 className="text-[26px] leading-tight font-extrabold tracking-tight">
                {mode === "fix" ? "What code can I fix?" : "Ask your document"}
              </h1>
              <p className="mt-2 max-w-[320px] text-[16px] leading-relaxed text-soft">
                {mode === "fix"
                  ? "Paste broken code below. You get every bug explained and a complete fix."
                  : "Choose a file, snap a photo or paste a link, then ask. Answers come only from what it says, with the quote."}
              </p>
              {mode === "fix" && (
                <div className="mt-6 w-full space-y-2 text-left">
                  <p className="chrome text-[12px] text-quiet uppercase">Try an example</p>
                  {EXAMPLES.map((ex) => (
                    <button
                      key={ex.title}
                      onClick={() => {
                        chat.setCode(ex.code);
                        chat.setLanguage(ex.language);
                      }}
                      className="flex min-h-[52px] w-full items-center justify-between border border-line bg-panel px-4 text-[15px] active:bg-ink/5"
                    >
                      {ex.title}
                      <span aria-hidden className="text-quiet">→</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )
        ) : (
          <div className="space-y-6">
            {messages.map((m) => {
              if (m.role === "user") {
                return (
                  <div key={m.id} className="space-y-2">
                    {m.context && <p className="ml-auto w-fit max-w-[88%] border border-line bg-stage px-3 py-2 text-[15px]">{m.context}</p>}
                    <CodeBlock
                      code={m.code}
                      language={m.language === "auto" ? undefined : m.language}
                      title="your code"
                      highlightLines={chat.highlightFor.get(m.id)}
                    />
                  </div>
                );
              }
              if (m.role === "question") {
                return (
                  <p key={m.id} className={`ml-auto w-fit max-w-[88%] border border-line bg-stage px-3 py-2 whitespace-pre-wrap ${m.study ? "chrome text-[13px]" : "text-[16px]"}`}>
                    {m.study ? `Make ${m.text.toLowerCase()}` : m.text}
                  </p>
                );
              }
              if (m.role === "error") {
                return (
                  <p key={m.id} role="alert" className="border border-bad/50 bg-bad/10 px-3 py-2 text-[15px] text-bad">
                    {m.text}
                  </p>
                );
              }
              return (
                <div key={m.id} className="text-[16px]">
                  {m.role === "assistant" ? (
                    <FixResultView result={m.result} />
                  ) : m.role === "study" ? (
                    <StudyView result={m.result} onJump={(q, d) => chat.jumpToQuote(q, d)} touch />
                  ) : showDraft && draft.replaceId === m.id ? (
                    <DraftAnswer text={draft.text} label="Writing a new answer" />
                  ) : (
                    <AnswerView
                      result={m.result}
                      sources={m.result.quotes.map((q) => chat.sourceOf(q.text, q.doc))}
                      onJump={(i) => chat.jumpTo(m.id, i)}
                      feedback={m.feedback}
                      onFeedback={(v) => chat.setFeedback(m.id, v)}
                      onRegenerate={loading ? undefined : () => void chat.regenerate(m.id)}
                      touch
                    />
                  )}
                </div>
              );
            })}
            {loading && !(showDraft && draft.replaceId) && (
              <div className="flex items-start gap-3" aria-live="polite">
                <DocketMark scale={2} className="bob shrink-0" />
                <div className="min-w-0 flex-1 text-[16px]">
                  {showDraft ? (
                    <DraftAnswer text={draft.text} label={chat.loadingLabel ?? "Reading the document"} />
                  ) : (
                    <span className="chrome cursor-blink text-[13px] text-quiet">{chat.loadingLabel ?? "Working"}</span>
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </main>

      {/* ── Composer, above the keyboard and the home indicator ── */}
      <footer className="shrink-0 border-t border-line bg-ground px-3 pt-3 pb-[max(12px,env(safe-area-inset-bottom))]">
        {chat.uploadError && (
          <p role="alert" className="mb-2 flex items-start gap-2 border border-bad/50 px-3 py-2 text-[14px] text-bad">
            <span className="flex-1">{chat.uploadError}</span>
            <button onClick={() => chat.setUploadError(null)} aria-label="Dismiss" className="-m-2 flex h-9 w-9 items-center justify-center text-quiet">
              <XIcon width={14} height={14} />
            </button>
          </p>
        )}
        {mode === "doc" && documents.length > 0 && messages.length > 0 && (
          <div className="-mx-3 mb-2 flex gap-1.5 overflow-x-auto px-3" data-tour="m-study">
            {STUDY_BUTTONS.map(({ kind, label, Icon }) => (
              <button
                key={kind}
                type="button"
                disabled={loading || chat.uploading}
                onClick={() => void chat.runStudy(kind)}
                className="chip flex min-h-10 shrink-0 items-center gap-1.5"
              >
                <Icon width={13} height={13} /> {label}
              </button>
            ))}
          </div>
        )}
        <MobileComposer chat={chat} />
      </footer>

      {/* ── Sheets ── */}
      <BottomSheet open={historyOpen} onClose={() => setHistoryOpen(false)} title="Your chats">
        <div className="space-y-3 p-4">
          <button
            onClick={() => {
              chat.newChat();
              setHistoryOpen(false);
            }}
            className="chrome flex h-12 w-full items-center justify-center gap-2 bg-ink text-[14px] text-ground active:opacity-80"
          >
            <PlusIcon width={16} height={16} /> New chat
          </button>
          <label className="flex h-11 items-center gap-2 border border-line px-3 text-quiet focus-within:border-quiet">
            <SearchIcon width={16} height={16} className="shrink-0" />
            <span className="sr-only">Search chats</span>
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search"
              className="w-full bg-transparent text-[16px] text-ink placeholder:text-quiet focus:outline-none"
            />
          </label>
          {groups.length === 0 && <p className="py-6 text-center text-[15px] text-quiet">{query ? "No chats match." : "No chats yet."}</p>}
          {groups.map((g) => (
            <section key={g.label}>
              <h3 className="chrome mb-1 text-[12px] text-quiet uppercase">{g.label}</h3>
              <ul className="divide-y divide-line border-y border-line">
                {g.items.map((s) => {
                  const Icon = modeOf(s) === "doc" ? FileTextIcon : BugIcon;
                  return (
                    <li key={s.id} className="flex items-center">
                      <button
                        onClick={() => {
                          chat.setActiveId(s.id);
                          setHistoryOpen(false);
                        }}
                        aria-current={s.id === chat.activeId ? "true" : undefined}
                        className={`flex min-h-[52px] min-w-0 flex-1 items-center gap-3 px-2 text-left text-[15px] active:bg-ink/5 ${
                          s.id === chat.activeId ? "text-ink" : "text-soft"
                        }`}
                      >
                        <Icon width={16} height={16} className="shrink-0 text-quiet" />
                        <span className="truncate">{s.title}</span>
                      </button>
                      {/* always visible: phones have no hover */}
                      <button
                        onClick={() => chat.deleteSession(s.id)}
                        aria-label={`Delete chat: ${s.title}`}
                        className="flex h-11 w-11 shrink-0 items-center justify-center text-quiet active:text-bad"
                      >
                        <TrashIcon width={16} height={16} />
                      </button>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
          {chat.active && (
            <button onClick={chat.exportChat} className="chrome h-11 w-full border border-line text-[13px] active:bg-ink/10">
              Export this chat (.md)
            </button>
          )}
          <WhatsAppLink
            label="Chat with Docket on WhatsApp"
            className="chrome flex h-11 w-full items-center justify-center gap-2 border border-line text-[13px] active:bg-ink/10"
          />
          <a href="/chat?view=desktop" className="chrome flex h-11 items-center justify-center text-[13px] text-quiet underline">
            Use the desktop version
          </a>
        </div>
      </BottomSheet>

      <BottomSheet
        open={mode === "doc" && documents.length > 0 && chat.showDoc}
        onClose={() => chat.setShowDoc(false)}
        title={documents[chat.viewDoc]?.name ?? "Document"}
        size="tall"
      >
        {documents.length > 0 && (
          <DocViewer
            documents={documents}
            active={chat.viewDoc}
            onSelectDoc={chat.setViewDoc}
            text={documents[chat.viewDoc]?.text ?? ""}
            pages={chat.pages}
            highlights={chat.highlights}
            focus={chat.focus}
            onClose={() => chat.setShowDoc(false)}
            onExplain={(p) => {
              chat.setShowDoc(false);
              void chat.submitQuestion(`Explain this passage in simple words: “${p}”`);
            }}
            onAskAbout={askAbout}
            hideHeader
            touch
          />
        )}
      </BottomSheet>

      <Tour
        steps={MOBILE_CHAT_TOUR}
        open={tourOpen}
        onClose={() => setTourOpen(false)}
        storageKey="docket.tour.mobile-chat"
        onAutoStart={() => setTourOpen(true)}
        // switch modes only when no chat is open, so the tour never pulls you out of a conversation
        onAction={(a) => !chat.active && a.startsWith("mode:") && chat.mode !== a.slice(5) && chat.newChat(a.slice(5) as Mode)}
      />
    </div>
  );
}
