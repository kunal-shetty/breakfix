"use client";

// Chat state and actions shared by the desktop chat (components/Chat.tsx) and the mobile chat
// (components/mobile/MobileChat.tsx): saved chats, both modes, documents (several per chat), asking
// with streamed answers, regenerate and feedback, study sets, theme, and where the document viewer points.

import { useEffect, useMemo, useRef, useState } from "react";
import type { AskStreamEvent, AskTurn, DocOverview, ExtractResult, FixResult, StudyKind, StudyResult } from "./types";
import {
  docsOf,
  modeOf,
  sessionToMarkdown,
  STUDY_LABELS,
  titleFrom,
  uid,
  type Feedback,
  type Message,
  type Mode,
  type Session,
  type SessionDocument,
} from "./sessions";
import { loadSessions, saveChanges } from "./storage";
import { indexDocument, locate, pageAt, splitPages, type Span } from "./locate";
import { allowedMode, DEFAULT_MODE, FIX_CODE_ENABLED } from "./features";
import { MAX_DOCUMENTS } from "./aiConfig";
import { isImageFile, ocrPdf, ocrPhoto } from "./clientOcr";
import { linkIn, sharedToFile, takeShared, type SharedItem } from "./androidShare";

export type Theme = "dark" | "light";
const THEME_KEY = "docket.theme";
const LANG_KEY = "docket.answer-language";

export type SourceSpan = Span & { page: number | null; doc: number };

/** An answer being written: shown while it streams in, then replaced by the checked result. */
export interface Draft {
  sessionId: string;
  text: string;
  /** Set when regenerating: the answer being replaced. */
  replaceId?: string;
}

const docPayload = (docs: SessionDocument[]) => docs.map((d) => ({ name: d.name, text: d.text }));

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
  const [pendingDocs, setPendingDocs] = useState<SessionDocument[]>([]);
  const [newLang, setNewLang] = useState("auto");
  const [uploading, setUploading] = useState(false);
  const [uploadStatus, setUploadStatus] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [question, setQuestion] = useState("");

  // document viewer
  const [showDoc, setShowDoc] = useState(false);
  const [viewDoc, setViewDoc] = useState(0);
  const [viewAnswerId, setViewAnswerId] = useState<string | null>(null);
  const [focus, setFocus] = useState<(Span & { doc: number; key: number }) | null>(null);
  const jumpSeq = useRef(0); // makes every jump a new focus, even to the same passage

  const [loadingId, setLoadingId] = useState<string | null>(null);
  const [loadingLabel, setLoadingLabel] = useState<string | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);

  /** The chats as last saved, to write only the ones that changed. */
  const saved = useRef<Map<string, Session>>(new Map());

  // Load saved chats and preferences once on the client.
  useEffect(() => {
    let cancelled = false;
    loadSessions().then((loaded) => {
      if (cancelled) return;
      saved.current = new Map(loaded.map((s) => [s.id, s]));
      setSessions(loaded);
      setHydrated(true);
    });
    const savedTheme = localStorage.getItem(THEME_KEY);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time hydration from localStorage
    setTheme(
      savedTheme === "light" || savedTheme === "dark"
        ? savedTheme
        : window.matchMedia("(prefers-color-scheme: light)").matches
          ? "light"
          : "dark",
    );
    setNewLang(localStorage.getItem(LANG_KEY) || "auto");
    setShowDoc(docOpenByDefault());
    // Deep links: ?mode=doc or ?mode=fix
    const linked = new URLSearchParams(window.location.search).get("mode");
    if (linked === "doc" || linked === "fix") setNewMode(allowedMode(linked));
    return () => {
      cancelled = true;
    };
    // docOpenByDefault is read once, on load
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Save the chats that changed (and forget deleted ones).
  useEffect(() => {
    if (!hydrated) return;
    const prev = saved.current;
    const changed = sessions.filter((s) => prev.get(s.id) !== s);
    const ids = new Set(sessions.map((s) => s.id));
    const deleted = [...prev.keys()].filter((id) => !ids.has(id));
    saved.current = new Map(sessions.map((s) => [s.id, s]));
    saveChanges(changed, deleted, sessions).then((ok) => setStorageFull(!ok));
  }, [sessions, hydrated]);

  const active = sessions.find((s) => s.id === activeId) ?? null;
  const mode: Mode = active ? modeOf(active) : newMode;
  const messages = useMemo(() => active?.messages ?? [], [active]);
  const loading = loadingId !== null && loadingId === activeId;
  const documents = useMemo(() => (active ? docsOf(active) : pendingDocs), [active, pendingDocs]);
  const answerLang = active ? (active.language ?? "auto") : newLang;
  const canAddDocument = mode === "doc" && documents.length < MAX_DOCUMENTS;

  // Where quotes live in each document, for the viewer and page labels.
  const docTexts = mode === "doc" ? documents.map((d) => d.text) : [];
  const textsKey = docTexts.map((t) => `${t.length}:${t.slice(0, 32)}`).join("|");
  // eslint-disable-next-line react-hooks/exhaustive-deps -- keyed on the texts, not the array identity
  const indexes = useMemo(() => docTexts.map(indexDocument), [textsKey]);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const pagesList = useMemo(() => docTexts.map(splitPages), [textsKey]);

  /** Finds a quote: in document `doc` if given, otherwise in whichever document has it. */
  function findQuote(quote: string, doc?: number): SourceSpan | null {
    const order = doc !== undefined && doc < indexes.length ? [doc] : indexes.map((_, i) => i);
    for (const i of order) {
      const span = locate(indexes[i], quote);
      if (span) return { ...span, doc: i, page: pageAt(pagesList[i], span.start) };
    }
    return null;
  }

  const sourcesById = useMemo(() => {
    const out = new Map<string, SourceSpan[]>();
    for (const m of messages) {
      if (m.role !== "answer" || !m.result.answerable) continue;
      out.set(m.id, m.result.quotes.map((q) => findQuote(q.text, q.doc)).filter((x): x is SourceSpan => x !== null));
    }
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [messages, indexes, pagesList]);
  const lastAnswerId = [...messages].reverse().find((m) => m.role === "answer")?.id ?? null;

  // When a new answer arrives (or a chat is opened), point the viewer at its first quote.
  useEffect(() => {
    if (!lastAnswerId) return;
    const first = sourcesById.get(lastAnswerId)?.[0];
    // eslint-disable-next-line react-hooks/set-state-in-effect -- follows the newest answer
    setViewAnswerId(lastAnswerId);
    if (first) {
      setViewDoc(first.doc);
      setFocus({ start: first.start, end: first.end, doc: first.doc, key: ++jumpSeq.current });
    }
    // sourcesById changes with every message; only a new answer should move the viewer
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lastAnswerId]);

  // Keep the viewer on a document that exists.
  const shownDoc = Math.min(viewDoc, Math.max(0, documents.length - 1));

  /** Where a quote is, for page and document labels. */
  function sourceOf(quote: string, doc?: number): { page: number | null; docName: string | null } | null {
    const s = findQuote(quote, doc);
    return s ? { page: s.page, docName: documents.length > 1 ? documents[s.doc].name : null } : null;
  }

  /** Opens the viewer at a quote (from an answer or a study card). */
  function jumpToQuote(quote: string, doc?: number, answerId: string | null = null) {
    const span = findQuote(quote, doc);
    if (!span) return;
    setViewAnswerId(answerId);
    setViewDoc(span.doc);
    setShowDoc(true);
    setFocus({ start: span.start, end: span.end, doc: span.doc, key: ++jumpSeq.current });
  }

  function jumpTo(answerId: string, quoteIndex: number) {
    const m = messages.find((x) => x.id === answerId);
    if (!m || m.role !== "answer") return;
    const q = m.result.quotes[quoteIndex];
    jumpToQuote(q.text, q.doc, answerId);
  }

  const highlights: Span[] = useMemo(() => {
    const list = ((viewAnswerId && sourcesById.get(viewAnswerId)) || []).filter((s) => s.doc === shownDoc);
    if (focus && focus.doc === shownDoc && !list.some((s) => s.start === focus.start && s.end === focus.end)) {
      list.push({ start: focus.start, end: focus.end, page: null, doc: focus.doc });
    }
    return list;
  }, [viewAnswerId, sourcesById, shownDoc, focus]);

  /* ---------- changing chats ---------- */

  function updateSession(sessionId: string, fn: (s: Session) => Session) {
    setSessions((all) => all.map((s) => (s.id === sessionId ? fn(s) : s)));
  }

  function appendMessage(sessionId: string, msg: Message) {
    updateSession(sessionId, (s) => ({ ...s, messages: [...s.messages, msg] }));
  }

  function replaceMessage(sessionId: string, id: string, msg: Message) {
    updateSession(sessionId, (s) => ({ ...s, messages: s.messages.map((m) => (m.id === id ? msg : m)) }));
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

  async function request<T>(sessionId: string, url: string, body: unknown, toMessage: (data: T) => Message, label: string) {
    setLoadingId(sessionId);
    setLoadingLabel(label);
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
      setLoadingLabel(null);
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
    }), "analyzing your code");
  }

  /* ---------- asking ---------- */

  /** Earlier question/answer pairs before message `uptoIndex` (the server only uses the questions). */
  function historyBefore(list: Message[], uptoIndex = list.length): AskTurn[] {
    const history: AskTurn[] = [];
    list.slice(0, uptoIndex).forEach((m, i) => {
      const next = list[i + 1];
      if (m.role === "question" && !m.study && next?.role === "answer") history.push({ question: m.text, answer: next.result.answer });
    });
    return history;
  }

  /** Asks /api/ask and shows the answer as it streams in. */
  async function ask(sessionId: string, body: Record<string, unknown>, replaceId?: string) {
    setLoadingId(sessionId);
    setLoadingLabel("reading the document");
    setDraft({ sessionId, text: "", replaceId });
    try {
      const res = await fetch("/api/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!res.ok || !res.body) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "Something went wrong.");
      }

      const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
      let buffer = "";
      let final: Message | null = null;
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += value;
        let nl: number;
        while ((nl = buffer.indexOf("\n")) >= 0) {
          const line = buffer.slice(0, nl).trim();
          buffer = buffer.slice(nl + 1);
          if (!line) continue;
          const e = JSON.parse(line) as AskStreamEvent;
          if (e.t === "delta") setDraft((d) => (d ? { ...d, text: d.text + e.text } : d));
          else if (e.t === "result") final = { id: uid(), role: "answer", result: e.result };
          else if (e.t === "error") throw new Error(e.error);
        }
      }
      if (!final) throw new Error("The answer was cut off. Please try again.");
      if (replaceId) replaceMessage(sessionId, replaceId, final);
      else appendMessage(sessionId, final);
    } catch (err) {
      appendMessage(sessionId, { id: uid(), role: "error", text: (err as Error).message });
    } finally {
      setLoadingId(null);
      setLoadingLabel(null);
      setDraft(null);
    }
  }

  /** Asks the typed question, or `text` (a suggested question, or "explain this passage"). */
  async function submitQuestion(text?: string) {
    const q = (text ?? question).trim();
    if (!q || documents.length === 0 || loadingId || uploading) return;
    const history = historyBefore(messages);
    const docs = documents;
    const sessionId = startOrAppend({ id: uid(), role: "question", text: q }, titleFrom(q), { documents: docs, language: answerLang });
    if (text === undefined) setQuestion("");
    setPendingDocs([]);
    await ask(sessionId, { documents: docPayload(docs), question: q, history, language: answerLang });
  }

  /** Asks the question behind an answer again, for a different answer. */
  async function regenerate(answerId: string) {
    if (!active || loadingId) return;
    const i = messages.findIndex((m) => m.id === answerId);
    const q = messages[i - 1];
    if (i < 1 || q?.role !== "question") return;
    await ask(
      active.id,
      { documents: docPayload(documents), question: q.text, history: historyBefore(messages, i - 1), language: answerLang, retry: true },
      answerId,
    );
  }

  function setFeedback(answerId: string, value: Feedback) {
    if (!active) return;
    updateSession(active.id, (s) => ({
      ...s,
      messages: s.messages.map((m) =>
        m.id === answerId && m.role === "answer" ? { ...m, feedback: m.feedback === value ? undefined : value } : m,
      ),
    }));
  }

  /** Flashcards, a quiz or key facts from the chat's documents. */
  async function runStudy(kind: StudyKind) {
    if (documents.length === 0 || loadingId || uploading) return;
    const docs = documents;
    const label = STUDY_LABELS[kind];
    const sessionId = startOrAppend(
      { id: uid(), role: "question", text: label, study: kind },
      titleFrom(`${label}: ${docs[0].name}`),
      { documents: docs, language: answerLang },
    );
    setPendingDocs([]);
    await request<StudyResult>(
      sessionId,
      "/api/study",
      { documents: docPayload(docs), kind, language: answerLang },
      (result) => ({ id: uid(), role: "study", result }),
      `making ${label.toLowerCase()}`,
    );
  }

  function setAnswerLang(lang: string) {
    if (active) updateSession(active.id, (s) => ({ ...s, language: lang }));
    else setNewLang(lang);
    localStorage.setItem(LANG_KEY, lang);
  }

  /* ---------- documents ---------- */

  /** Updates a document wherever it is: still pending, or already in a chat. */
  function updateDoc(docId: string, patch: Partial<SessionDocument>) {
    setPendingDocs((list) => list.map((d) => (d.id === docId ? { ...d, ...patch } : d)));
    setSessions((all) =>
      all.some((s) => s.documents?.some((d) => d.id === docId))
        ? all.map((s) =>
            s.documents?.some((d) => d.id === docId)
              ? { ...s, documents: s.documents.map((d) => (d.id === docId ? { ...d, ...patch } : d)) }
              : s,
          )
        : all,
    );
  }

  async function fetchOverview(doc: SessionDocument & { id: string }) {
    try {
      const res = await fetch("/api/overview", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: doc.name, text: doc.text, language: answerLang }),
      });
      if (!res.ok) return;
      const overview = (await res.json()) as DocOverview;
      if (overview.summary || overview.questions.length) updateDoc(doc.id, { overview });
    } catch {
      // the overview is a nicety; the document works without it
    }
  }

  function addDoc(doc: Omit<SessionDocument, "id">) {
    if (documents.some((d) => d.name === doc.name && d.text.length === doc.text.length)) {
      throw new Error(`${doc.name} is already attached.`);
    }
    if (documents.length >= MAX_DOCUMENTS) throw new Error(`A chat can hold up to ${MAX_DOCUMENTS} documents.`);
    const withId = { ...doc, id: uid() };
    if (active) {
      updateSession(active.id, (s) => ({ ...s, documents: [...docsOf(s), withId], document: undefined }));
    } else {
      setPendingDocs((list) => [...list, withId]);
    }
    setViewDoc(documents.length);
    void fetchOverview(withId);
  }

  async function attachDocument(file: File) {
    if (uploading) return;
    setUploading(true);
    setUploadError(null);
    setUploadStatus("reading document");
    try {
      if (isImageFile(file)) {
        setUploadStatus("reading the photo");
        const text = await ocrPhoto(file);
        if (text.length < 10) throw new Error("No text found in this photo. Try a sharper photo taken straight on.");
        addDoc({ name: file.name, text, truncated: false, ocr: true });
        return;
      }

      const form = new FormData();
      form.append("file", file);
      const res = await fetch("/api/extract", { method: "POST", body: form });
      const data = await res.json();
      if (res.ok) {
        const r = data as ExtractResult;
        addDoc({ name: r.name, text: r.text, truncated: r.truncated });
        return;
      }
      if (!data.scanned) throw new Error(data.error || "Could not read this file.");

      // A scanned PDF: read its pages with OCR.
      const { text, truncated } = await ocrPdf(file, (done, total) =>
        setUploadStatus(`scanned pdf · reading page ${Math.min(done + 1, total)} of ${total}`),
      );
      if (text.replace(/\[page \d+\]|\s/g, "").length < 20) throw new Error("No text could be read from this scanned PDF.");
      addDoc({ name: file.name, text, truncated, ocr: true });
    } catch (err) {
      setUploadError((err as Error).message);
    } finally {
      setUploading(false);
      setUploadStatus(null);
    }
  }

  async function attachUrl(url: string) {
    if (uploading || !url.trim()) return false;
    setUploading(true);
    setUploadError(null);
    setUploadStatus("fetching the link");
    try {
      const res = await fetch("/api/extract-url", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: url.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Couldn't import that link.");
      const r = data as ExtractResult;
      addDoc({ name: r.name, text: r.text, truncated: r.truncated });
      return true;
    } catch (err) {
      setUploadError((err as Error).message);
      return false;
    } finally {
      setUploading(false);
      setUploadStatus(null);
    }
  }

  /** Removes a document before the first question (afterwards answers depend on it). */
  function removePendingDoc(index: number) {
    setPendingDocs((list) => list.filter((_, i) => i !== index));
    setViewDoc(0);
  }

  // Files and links shared from other Android apps. Uses refs so the listener sees current state.
  const attachRef = useRef({ attachDocument, attachUrl, newChat: () => {} });
  useEffect(() => {
    attachRef.current = { attachDocument, attachUrl, newChat: () => newChat("doc") };
  });
  useEffect(() => {
    if (!hydrated) return;
    const take = (item: SharedItem | null) => {
      if (!item) return;
      attachRef.current.newChat();
      // let the new chat render before attaching
      setTimeout(() => {
        if (item.kind === "file") void attachRef.current.attachDocument(sharedToFile(item));
        else {
          const link = linkIn(item.text);
          if (link) void attachRef.current.attachUrl(link);
        }
      }, 0);
    };
    take(takeShared());
    const onShared = () => take(takeShared());
    window.addEventListener("docket:shared", onShared);
    return () => window.removeEventListener("docket:shared", onShared);
  }, [hydrated]);

  /* ---------- misc ---------- */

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
    setPendingDocs([]);
    setUploadError(null);
    setViewDoc(0);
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
    sessions: visibleSessions, activeId, setActiveId, active, messages, storageFull, newChat, deleteSession, exportChat, hydrated,
    // mode + theme
    mode, theme, toggleTheme,
    // fix mode
    code, setCode, context, setContext, language, setLanguage, submitFix, highlightFor,
    // documents
    documents, pendingDocs, canAddDocument, uploading, uploadStatus, uploadError, setUploadError,
    attachDocument, attachUrl, removePendingDoc,
    // asking
    question, setQuestion, submitQuestion, regenerate, setFeedback, runStudy, answerLang, setAnswerLang, draft,
    // viewer
    showDoc, setShowDoc, viewDoc: shownDoc, setViewDoc, pages: pagesList[shownDoc] ?? [], highlights,
    focus: focus && focus.doc === shownDoc ? focus : null, jumpTo, jumpToQuote, sourceOf,
    // requests
    loading, loadingId, loadingLabel,
  };
}

export type ChatState = ReturnType<typeof useChatState>;
