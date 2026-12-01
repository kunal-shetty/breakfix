"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { groupByDate, modeOf, sessionMatches, type Mode } from "@/lib/sessions";
import { useChatState } from "@/lib/useChatState";
import AnswerView from "../AnswerView";
import CodeBlock from "../CodeBlock";
import DocketMark from "../DocketMark";
import DocViewer from "../DocViewer";
import FixResultView from "../FixResultView";
import { BugIcon, ClockIcon, FileTextIcon, MoonIcon, PlusIcon, SearchIcon, SunIcon, TrashIcon } from "../icons";
import BottomSheet from "./BottomSheet";
import MobileComposer from "./MobileComposer";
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
  const scrollRef = useRef<HTMLDivElement>(null);
  const { messages, loading, mode, document } = chat;

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages.length, loading]);

  const groups = useMemo(() => {
    const q = query.trim().toLowerCase();
    return groupByDate(q ? chat.sessions.filter((s) => sessionMatches(s, q)) : chat.sessions);
  }, [chat.sessions, query]);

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

        {mode === "doc" && document && (
          <div className="flex items-center gap-2 border-t border-line py-1 pr-1 pl-4">
            <FileTextIcon width={15} height={15} className="shrink-0 text-accent" />
            <span className="chrome min-w-0 flex-1 truncate text-[13px]">{document.name}</span>
            {!chat.active && (
              <button className="chrome h-11 px-3 text-[13px] text-quiet active:bg-ink/10" onClick={() => chat.setPendingDoc(null)}>
                Remove
              </button>
            )}
            <button
              data-tour="m-view-doc"
              className="chrome h-11 border border-line px-4 text-[13px] active:bg-ink/10"
              onClick={() => chat.setShowDoc(true)}
            >
              View
            </button>
          </div>
        )}
      </header>

      {chat.storageFull && (
        <p className="chrome shrink-0 border-b border-warn/40 bg-warn/10 px-4 py-2 text-[12px] text-warn">
          Storage is full, so new chats won&apos;t be saved. Delete old chats from history.
        </p>
      )}

      {/* ── Messages ── */}
      <main ref={scrollRef} className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-5">
        {messages.length === 0 ? (
          <div className="flex min-h-full flex-col items-center justify-center pb-6 text-center">
            <DocketMark scale={5} className="bob mb-5" />
            <h1 className="text-[26px] leading-tight font-extrabold tracking-tight">
              {mode === "fix" ? "What code can I fix?" : "Ask your document"}
            </h1>
            <p className="mt-2 max-w-[320px] text-[16px] leading-relaxed text-soft">
              {mode === "fix"
                ? "Paste broken code below. You get every bug explained and a complete fix."
                : "Choose a file below, then ask. Answers come only from what it says, with the quote."}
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
                  <p key={m.id} className="ml-auto w-fit max-w-[88%] border border-line bg-stage px-3 py-2 text-[16px] whitespace-pre-wrap">
                    {m.text}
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
                  ) : (
                    <AnswerView
                      result={m.result}
                      sources={m.result.quotes.map((q) => chat.sourceOf(q.text))}
                      onJump={(i) => chat.jumpTo(m.id, i)}
                    />
                  )}
                </div>
              );
            })}
            {loading && (
              <div className="flex items-center gap-3" aria-live="polite">
                <DocketMark scale={2} className="bob" />
                <span className="chrome cursor-blink text-[13px] text-quiet">
                  {mode === "fix" ? "Analyzing your code" : "Reading the document"}
                </span>
              </div>
            )}
          </div>
        )}
      </main>

      {/* ── Composer, above the keyboard and the home indicator ── */}
      <footer className="shrink-0 border-t border-line bg-ground px-3 pt-3 pb-[max(12px,env(safe-area-inset-bottom))]">
        {chat.uploadError && (
          <p role="alert" className="mb-2 border border-bad/50 px-3 py-2 text-[14px] text-bad">
            {chat.uploadError}
          </p>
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
          <a href="/chat?view=desktop" className="chrome flex h-11 items-center justify-center text-[13px] text-quiet underline">
            Use the desktop version
          </a>
        </div>
      </BottomSheet>

      <BottomSheet
        open={mode === "doc" && !!document && chat.showDoc}
        onClose={() => chat.setShowDoc(false)}
        title={document?.name ?? "Document"}
        size="tall"
      >
        {document && (
          <DocViewer
            name={document.name}
            text={document.text}
            pages={chat.pages}
            highlights={chat.highlights}
            focus={chat.focus}
            onClose={() => chat.setShowDoc(false)}
            hideHeader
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
