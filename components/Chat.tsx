"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import * as cherryBlossoms from "pixelfx/fx/weather/cherry-blossoms";
import * as shootingStars from "pixelfx/fx/weather/shooting-stars";
import type { AskResult, AskTurn, ExtractResult, FixResult } from "@/lib/types";
import {
  loadSessions,
  modeOf,
  saveSessions,
  sessionToMarkdown,
  titleFrom,
  uid,
  type Message,
  type Mode,
  type Session,
  type SessionDocument,
} from "@/lib/sessions";
import { indexDocument, locate, pageAt, splitPages, type Span } from "@/lib/locate";
import AnswerView from "./AnswerView";
import CodeBlock from "./CodeBlock";
import Composer from "./Composer";
import DocComposer from "./DocComposer";
import FixResultView from "./FixResultView";
import DocketMark from "./DocketMark";
import DocViewer from "./DocViewer";
import PixelFx from "./PixelFx";
import Sidebar from "./Sidebar";
import { BugIcon, DownloadIcon, FileTextIcon, LoopIcon, MoonIcon, SearchIcon, SidebarIcon, SunIcon, ZapIcon } from "./icons";

type Theme = "dark" | "light";
const THEME_KEY = "docket.theme";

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
  { icon: <FileTextIcon width={18} height={18} />, title: "1 · Drop a document", desc: "PDF, Word, Markdown or plain text. It stays in your browser with the chat." },
  { icon: <SearchIcon width={18} height={18} />, title: "2 · Ask about it", desc: "Follow-up questions work. Long documents are searched for the relevant parts." },
  { icon: <ZapIcon width={18} height={18} />, title: "3 · Answers stay grounded", desc: "Every answer must quote the document. If it isn't in there, you'll be told so." },
];

export default function Chat() {
  const [sessions, setSessions] = useState<Session[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [hydrated, setHydrated] = useState(false);
  const [storageFull, setStorageFull] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [theme, setTheme] = useState<Theme>("dark");
  const [newMode, setNewMode] = useState<Mode>("fix");
  // fix mode inputs
  const [code, setCode] = useState("");
  const [context, setContext] = useState("");
  const [language, setLanguage] = useState("auto");
  // doc mode inputs
  const [pendingDoc, setPendingDoc] = useState<SessionDocument | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [question, setQuestion] = useState("");

  // document viewer
  const [showDoc, setShowDoc] = useState(true);
  const [viewAnswerId, setViewAnswerId] = useState<string | null>(null);
  const [focus, setFocus] = useState<(Span & { key: number }) | null>(null);
  const jumpSeq = useRef(0); // makes every jump a new focus, even to the same passage

  const [loadingId, setLoadingId] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  // Load saved chats once on the client.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time hydration from localStorage
    setSessions(loadSessions());
    setHydrated(true);
    const saved = localStorage.getItem(THEME_KEY);
    setTheme(
      saved === "light" || saved === "dark"
        ? saved
        : window.matchMedia("(prefers-color-scheme: light)").matches
          ? "light"
          : "dark",
    );
    if (window.innerWidth < 768) setSidebarOpen(false);
    // On small screens the document opens as an overlay, so start with it closed.
    if (window.innerWidth < 1024) setShowDoc(false);
    // Deep links from the landing page: /chat?mode=doc or /chat?mode=fix
    const linked = new URLSearchParams(window.location.search).get("mode");
    if (linked === "doc" || linked === "fix") setNewMode(linked);
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reflects whether the browser accepted the save
    if (hydrated) setStorageFull(!saveSessions(sessions));
  }, [sessions, hydrated]);

  const active = sessions.find((s) => s.id === activeId) ?? null;
  const mode: Mode = active ? modeOf(active) : newMode;
  const messages = useMemo(() => active?.messages ?? [], [active]);
  const loading = loadingId !== null && loadingId === activeId;
  const document = active ? (active.document ?? null) : pendingDoc;

  // Where each answer's quotes live in the document, for the viewer.
  const docText = mode === "doc" ? (document?.text ?? "") : "";
  const docIndex = useMemo(() => indexDocument(docText), [docText]);
  const pages = useMemo(() => splitPages(docText), [docText]);
  const sourcesById = useMemo(() => {
    const out = new Map<string, (Span & { page: number | null })[]>();
    for (const m of messages) {
      if (m.role !== "answer" || !m.result.answerable) continue;
      out.set(
        m.id,
        m.result.quotes.map((q) => {
          const span = locate(docIndex, q.text);
          return span ? { ...span, page: pageAt(pages, span.start) } : null;
        }).filter((x): x is Span & { page: number | null } => x !== null),
      );
    }
    return out;
  }, [messages, docIndex, pages]);
  const lastAnswerId = [...messages].reverse().find((m) => m.role === "answer")?.id ?? null;

  // When a new answer arrives (or a chat is opened), show where its first quote came from.
  useEffect(() => {
    if (!lastAnswerId) return;
    const first = sourcesById.get(lastAnswerId)?.[0];
    // eslint-disable-next-line react-hooks/set-state-in-effect -- follows the newest answer
    setViewAnswerId(lastAnswerId);
    if (first) setFocus({ start: first.start, end: first.end, key: ++jumpSeq.current });
    // sourcesById changes with every message; only a new answer should move the viewer
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lastAnswerId]);

  function jumpTo(answerId: string, quoteIndex: number) {
    const m = messages.find((x) => x.id === answerId);
    if (!m || m.role !== "answer") return;
    const span = locate(docIndex, m.result.quotes[quoteIndex].text);
    if (!span) return;
    setViewAnswerId(answerId);
    setShowDoc(true);
    setFocus({ ...span, key: ++jumpSeq.current });
  }

  const viewerOpen = mode === "doc" && !!document && showDoc;

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages.length, loading]);

  function appendMessage(sessionId: string, msg: Message) {
    setSessions((all) => all.map((s) => (s.id === sessionId ? { ...s, messages: [...s.messages, msg] } : s)));
  }

  /** Adds the user's message to the active chat, or starts a chat with it. Returns the chat id. */
  function startOrAppend(userMsg: Message, title: string, extra: Partial<Session> = {}): string {
    if (activeId) {
      appendMessage(activeId, userMsg);
      return activeId;
    }
    const id = uid();
    setSessions((all) => [{ id, title, createdAt: Date.now(), mode, messages: [userMsg], ...extra }, ...all]);
    setActiveId(id);
    return id;
  }

  async function request<T>(sessionId: string, url: string, body: unknown, toMessage: (data: T) => Message) {
    setLoadingId(sessionId);
    try {
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Something went wrong.");
      appendMessage(sessionId, toMessage(data as T));
    } catch (err) {
      appendMessage(sessionId, { id: uid(), role: "error", text: (err as Error).message });
    } finally {
      setLoadingId(null);
    }
  }

  async function submitFix() {
    const trimmed = code.trim();
    if (!trimmed || loadingId) return;
    const sessionId = startOrAppend(
      { id: uid(), role: "user", code: trimmed, language, context },
      titleFrom(trimmed, context),
    );
    setCode("");
    setContext("");
    await request<FixResult>(sessionId, "/api/fix", { code: trimmed, language, context }, (result) => ({
      id: uid(),
      role: "assistant",
      result,
    }));
  }

  async function submitQuestion() {
    const q = question.trim();
    if (!q || !document || loadingId) return;

    // Earlier Q&A pairs, so follow-up questions make sense.
    const history: AskTurn[] = [];
    messages.forEach((m, i) => {
      const next = messages[i + 1];
      if (m.role === "question" && next?.role === "answer") history.push({ question: m.text, answer: next.result.answer });
    });

    const sessionId = startOrAppend({ id: uid(), role: "question", text: q }, titleFrom(q), { document });
    setQuestion("");
    setPendingDoc(null);
    await request<AskResult>(sessionId, "/api/ask", { document: document.text, question: q, history }, (result) => ({
      id: uid(),
      role: "answer",
      result,
    }));
  }

  async function attachDocument(file: File) {
    setUploading(true);
    setUploadError(null);
    try {
      const form = new FormData();
      form.append("file", file);
      const res = await fetch("/api/extract", { method: "POST", body: form });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not read this file.");
      const r = data as ExtractResult;
      setPendingDoc({ name: r.name, text: r.text, truncated: r.truncated });
    } catch (err) {
      setUploadError((err as Error).message);
    } finally {
      setUploading(false);
    }
  }

  function toggleTheme() {
    const next: Theme = theme === "dark" ? "light" : "dark";
    setTheme(next);
    localStorage.setItem(THEME_KEY, next);
  }

  function newChat(m: Mode = mode) {
    setActiveId(null);
    setNewMode(m);
    setCode("");
    setContext("");
    setLanguage("auto");
    setQuestion("");
    setPendingDoc(null);
    setUploadError(null);
  }

  function deleteSession(id: string) {
    setSessions((all) => all.filter((s) => s.id !== id));
    if (id === activeId) setActiveId(null);
  }

  function exportChat() {
    if (!active) return;
    const blob = new Blob([sessionToMarkdown(active)], { type: "text/markdown" });
    const a = window.document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `${active.title.replace(/[^\w-]+/g, "_").slice(0, 40) || "chat"}.md`;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  // Lines flagged by the reply that follows each user message.
  const highlightFor = new Map<string, number[]>();
  messages.forEach((m, i) => {
    const next = messages[i + 1];
    if (m.role === "user" && next?.role === "assistant") {
      highlightFor.set(m.id, next.result.issues.map((x) => x.line).filter((l): l is number => l !== null));
    }
  });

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
        <DocComposer
          document={document}
          canChangeDocument={!active}
          uploading={uploading}
          onAttach={attachDocument}
          onRemove={() => setPendingDoc(null)}
          question={question}
          setQuestion={setQuestion}
          loading={loading}
          onSubmit={submitQuestion}
        />
        {uploadError && <p className="chrome border border-bad/50 px-3 py-2 text-bad">{uploadError}</p>}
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
              onShowExamples={() => {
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
          <div className="flex gap-1.5" role="group" aria-label="Mode">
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

          <div className="ml-auto flex items-center gap-1.5">
            {mode === "doc" && document && (
              <button
                onClick={() => setShowDoc((v) => !v)}
                aria-pressed={showDoc}
                title={showDoc ? "Hide document" : "Show document"}
                className="chip flex items-center gap-1.5"
              >
                <FileTextIcon width={13} height={13} /> <span className="hidden sm:inline">document</span>
              </button>
            )}
            <button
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
            browser storage is full, so new chats won&apos;t be saved. delete old chats (large documents take the most room).
          </p>
        )}

        <div className="flex min-h-0 flex-1">
        {viewerOpen && document && (
          <div className="fixed inset-0 z-40 lg:static lg:z-auto lg:w-[46%] lg:max-w-[760px] lg:shrink-0 lg:border-r lg:border-line">
            <DocViewer
              name={document.name}
              text={document.text}
              pages={pages}
              highlights={(viewAnswerId && sourcesById.get(viewAnswerId)) || []}
              focus={focus}
              onClose={() => setShowDoc(false)}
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
                  {mode === "fix" ? "What code can I fix?" : "Ask your document."}
                </h1>
                <p className="mt-2 max-w-[520px] text-[16px] text-quiet">
                  {mode === "fix"
                    ? "Paste broken code. You get every bug explained and a complete fixed version."
                    : "Upload a file and ask questions. Answers come strictly from what it says, nothing else."}
                </p>
              </div>

              <div className="step-in" style={{ animationDelay: "60ms" }}>
                {composer}
              </div>

              <div className="mt-4 grid gap-2 sm:grid-cols-3">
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
            </div>

            <p className="chrome relative text-[11px] text-dim">
              {mode === "fix"
                ? "answers are generated by an llm and may contain mistakes. always test the fixed code."
                : "the model is told to use only your document, and answers without a matching quote are withheld."}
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
                        className="step-in ml-auto w-fit max-w-[85%] border border-line bg-stage px-4 py-2.5 whitespace-pre-wrap text-body"
                      >
                        {m.text}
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
                      <DocketMark scale={2} className="shrink-0" />
                      <div className="min-w-0 flex-1">
                        {m.role === "assistant" ? (
                          <FixResultView result={m.result} />
                        ) : (
                          <AnswerView
                            result={m.result}
                            sources={m.result.quotes.map((q) => {
                              const span = locate(docIndex, q.text);
                              return span ? { page: pageAt(pages, span.start) } : null;
                            })}
                            onJump={(i) => jumpTo(m.id, i)}
                          />
                        )}
                      </div>
                    </div>
                  );
                })}

                {loading && (
                  <div className="step-in flex items-center gap-3">
                    <DocketMark scale={2} className="bob shrink-0" />
                    <span className="chrome cursor-blink text-quiet">
                      {mode === "fix" ? "analyzing your code" : "reading the document"}
                    </span>
                  </div>
                )}
              </div>
            </div>

            <div className="border-t border-line px-4 pt-3 pb-4 sm:px-6">
              <div className="mx-auto max-w-[840px]">{composer}</div>
            </div>
          </>
        )}
        </div>
        </div>
      </main>
    </div>
  );
}
