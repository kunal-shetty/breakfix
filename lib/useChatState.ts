"use client";

// Chat state and actions shared by the desktop chat (components/Chat.tsx) and the mobile chat
// (components/mobile/MobileChat.tsx): saved chats, both modes, document upload, asking, fixing,
// theme, and where the document viewer should point.

import { useEffect, useMemo, useRef, useState } from "react";
import type { AskResult, AskTurn, ExtractResult, FixResult } from "./types";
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
} from "./sessions";
import { indexDocument, locate, pageAt, splitPages, type Span } from "./locate";
import { allowedMode, DEFAULT_MODE, FIX_CODE_ENABLED } from "./features";

export type Theme = "dark" | "light";
const THEME_KEY = "docket.theme";

export type SourceSpan = Span & { page: number | null };

export function useChatState({ docOpenByDefault }: { docOpenByDefault: () => boolean }) {
  const [sessions, setSessions] = useState<Session[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [hydrated, setHydrated] = useState(false);
  const [storageFull, setStorageFull] = useState(false);
  const [theme, setTheme] = useState<Theme>("dark");
  const [newMode, setNewMode] = useState<Mode>(DEFAULT_MODE);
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
  const [showDoc, setShowDoc] = useState(false);
  const [viewAnswerId, setViewAnswerId] = useState<string | null>(null);
  const [focus, setFocus] = useState<(Span & { key: number }) | null>(null);
  const jumpSeq = useRef(0); // makes every jump a new focus, even to the same passage

  const [loadingId, setLoadingId] = useState<string | null>(null);

  // Load saved chats and preferences once on the client.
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
    setShowDoc(docOpenByDefault());
    // Deep links: ?mode=doc or ?mode=fix
    const linked = new URLSearchParams(window.location.search).get("mode");
    if (linked === "doc" || linked === "fix") setNewMode(allowedMode(linked));
    // docOpenByDefault is read once, on load
    // eslint-disable-next-line react-hooks/exhaustive-deps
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
    const out = new Map<string, SourceSpan[]>();
    for (const m of messages) {
      if (m.role !== "answer" || !m.result.answerable) continue;
      out.set(
        m.id,
        m.result.quotes
          .map((q) => {
            const span = locate(docIndex, q.text);
            return span ? { ...span, page: pageAt(pages, span.start) } : null;
          })
          .filter((x): x is SourceSpan => x !== null),
      );
    }
    return out;
  }, [messages, docIndex, pages]);
  const lastAnswerId = [...messages].reverse().find((m) => m.role === "answer")?.id ?? null;

  // When a new answer arrives (or a chat is opened), point the viewer at its first quote.
  useEffect(() => {
    if (!lastAnswerId) return;
    const first = sourcesById.get(lastAnswerId)?.[0];
    // eslint-disable-next-line react-hooks/set-state-in-effect -- follows the newest answer
    setViewAnswerId(lastAnswerId);
    if (first) setFocus({ start: first.start, end: first.end, key: ++jumpSeq.current });
    // sourcesById changes with every message; only a new answer should move the viewer
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lastAnswerId]);

  /** Where a quote is, for page labels. */
  function sourceOf(quote: string): { page: number | null } | null {
    const span = locate(docIndex, quote);
    return span ? { page: pageAt(pages, span.start) } : null;
  }

  /** Opens the viewer at the given quote of an answer. */
  function jumpTo(answerId: string, quoteIndex: number) {
    const m = messages.find((x) => x.id === answerId);
    if (!m || m.role !== "answer") return;
    const span = locate(docIndex, m.result.quotes[quoteIndex].text);
    if (!span) return;
    setViewAnswerId(answerId);
    setShowDoc(true);
    setFocus({ ...span, key: ++jumpSeq.current });
  }

  const highlights = (viewAnswerId && sourcesById.get(viewAnswerId)) || [];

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

    // Earlier questions, so follow-ups make sense (the server only uses the questions).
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
    setNewMode(allowedMode(m));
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

  // While fix-code mode is hidden, its older chats are hidden from history too (not deleted).
  const visibleSessions = FIX_CODE_ENABLED ? sessions : sessions.filter((s) => modeOf(s) === "doc");

  return {
    // chats
    sessions: visibleSessions, activeId, setActiveId, active, messages, storageFull, newChat, deleteSession, exportChat,
    // mode + theme
    mode, theme, toggleTheme,
    // fix mode
    code, setCode, context, setContext, language, setLanguage, submitFix, highlightFor,
    // doc mode
    document, pendingDoc, setPendingDoc, uploading, uploadError, attachDocument, question, setQuestion, submitQuestion,
    // viewer
    showDoc, setShowDoc, pages, highlights, focus, jumpTo, sourceOf,
    // requests
    loading, loadingId,
  };
}

export type ChatState = ReturnType<typeof useChatState>;
