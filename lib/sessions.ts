import type { AskResult, FixResult } from "./types";

export type Mode = "fix" | "doc";

export type Message =
  | { id: string; role: "user"; code: string; language: string; context: string }
  | { id: string; role: "assistant"; result: FixResult }
  | { id: string; role: "question"; text: string }
  | { id: string; role: "answer"; result: AskResult }
  | { id: string; role: "error"; text: string };

export interface SessionDocument {
  name: string;
  text: string;
  truncated: boolean;
}

export interface Session {
  id: string;
  title: string;
  createdAt: number;
  /** Missing on chats saved before document mode existed: those are "fix". */
  mode?: Mode;
  document?: SessionDocument;
  messages: Message[];
}

const KEY = "code-fixer.sessions.v1";

export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);

export const modeOf = (s: Session): Mode => s.mode ?? "fix";

export function loadSessions(): Session[] {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as Session[]) : [];
  } catch {
    return [];
  }
}

/** Saves chats; returns false if the browser refused (usually storage full from large documents). */
export function saveSessions(sessions: Session[]): boolean {
  try {
    localStorage.setItem(KEY, JSON.stringify(sessions.slice(0, 100)));
    return true;
  } catch {
    return false;
  }
}

export function titleFrom(text: string, context = ""): string {
  const src = context.trim() || text.split("\n").find((l) => l.trim()) || "Untitled";
  const t = src.trim();
  return t.length > 48 ? t.slice(0, 48) + "…" : t;
}

export function groupByDate(sessions: Session[]) {
  // Sessions only exist on the client (localStorage), so this never reads the clock during prerender.
  if (sessions.length === 0) return [];
  const startOfToday = new Date().setHours(0, 0, 0, 0);
  const day = 86_400_000;
  const groups: { label: string; items: Session[] }[] = [
    { label: "Today", items: [] },
    { label: "Yesterday", items: [] },
    { label: "Previous 7 days", items: [] },
    { label: "Older", items: [] },
  ];
  for (const s of sessions) {
    if (s.createdAt >= startOfToday) groups[0].items.push(s);
    else if (s.createdAt >= startOfToday - day) groups[1].items.push(s);
    else if (s.createdAt >= startOfToday - 7 * day) groups[2].items.push(s);
    else groups[3].items.push(s);
  }
  return groups.filter((g) => g.items.length);
}

export function sessionMatches(s: Session, q: string): boolean {
  if (s.title.toLowerCase().includes(q)) return true;
  if (s.document?.name.toLowerCase().includes(q)) return true;
  return s.messages.some(
    (m) =>
      (m.role === "user" && m.code.toLowerCase().includes(q)) ||
      (m.role === "question" && m.text.toLowerCase().includes(q)),
  );
}

export function sessionToMarkdown(s: Session): string {
  const out: string[] = [`# ${s.title}`, ""];
  if (s.document) out.push(`Document: **${s.document.name}**`, "");
  for (const m of s.messages) {
    if (m.role === "user") {
      out.push("## Your code", "");
      if (m.context) out.push(`> ${m.context}`, "");
      out.push("```" + (m.language === "auto" ? "" : m.language), m.code, "```", "");
    } else if (m.role === "assistant") {
      const r = m.result;
      out.push("## Review", "", r.summary, "", "### Issues", "");
      r.issues.forEach((i, n) => {
        out.push(
          `${n + 1}. **${i.title}** (${i.severity}${i.line !== null ? `, line ${i.line}` : ""})`,
          `   - Problem: ${i.problem}`,
          `   - Why: ${i.why}`,
          `   - Fix: ${i.fix}`,
        );
      });
      out.push("", "### Fixed code", "", "```" + r.language, r.fixedCode, "```", "");
    } else if (m.role === "question") {
      out.push(`## Q: ${m.text}`, "");
    } else if (m.role === "answer") {
      out.push(m.result.answer, "");
      for (const q of m.result.quotes) out.push(`> "${q.text}"`, "");
    } else {
      out.push(`> Error: ${m.text}`, "");
    }
  }
  return out.join("\n");
}
