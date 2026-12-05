import type { AskResult, DocOverview, FixResult, StudyKind, StudyResult } from "./types";

export type Mode = "fix" | "doc";

export type Feedback = "up" | "down";

export type Message =
  | { id: string; role: "user"; code: string; language: string; context: string }
  | { id: string; role: "assistant"; result: FixResult }
  | { id: string; role: "question"; text: string; study?: StudyKind }
  | { id: string; role: "answer"; result: AskResult; feedback?: Feedback }
  | { id: string; role: "study"; result: StudyResult }
  | { id: string; role: "error"; text: string };

export interface SessionDocument {
  /** Missing on documents saved before a chat could hold several. */
  id?: string;
  name: string;
  text: string;
  truncated: boolean;
  /** Read with OCR (a scanned PDF or a photo). */
  ocr?: boolean;
  /** Summary and suggested questions, filled in shortly after the document is attached. */
  overview?: DocOverview;
}

export interface Session {
  id: string;
  title: string;
  createdAt: number;
  /** Missing on chats saved before document mode existed: those are "fix". */
  mode?: Mode;
  /** The chat's documents. */
  documents?: SessionDocument[];
  /** Chats saved before a chat could hold several documents have this instead. */
  document?: SessionDocument;
  /** Language answers are written in ("auto" or missing: the question's language). */
  language?: string;
  messages: Message[];
}

export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);

export const modeOf = (s: Session): Mode => s.mode ?? "fix";

/** A chat's documents, for chats saved either way. */
export const docsOf = (s: Session): SessionDocument[] => s.documents ?? (s.document ? [s.document] : []);

export const STUDY_LABELS: Record<StudyKind, string> = {
  flashcards: "Flashcards",
  quiz: "Quiz",
  facts: "Key facts",
};

export function titleFrom(text: string, context = ""): string {
  const src = context.trim() || text.split("\n").find((l) => l.trim()) || "Untitled";
  const t = src.trim();
  return t.length > 48 ? t.slice(0, 48) + "…" : t;
}

export function groupByDate(sessions: Session[]) {
  // Sessions only exist on the client, so this never reads the clock during prerender.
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
  if (docsOf(s).some((d) => d.name.toLowerCase().includes(q))) return true;
  return s.messages.some(
    (m) =>
      (m.role === "user" && m.code.toLowerCase().includes(q)) ||
      (m.role === "question" && m.text.toLowerCase().includes(q)),
  );
}

function studyToMarkdown(r: StudyResult, out: string[]) {
  if (r.kind === "flashcards") {
    r.items.forEach((c, i) => out.push(`${i + 1}. **${c.front}**`, `   ${c.back}`, `   > "${c.quote}"`));
  } else if (r.kind === "quiz") {
    const letters = "ABCDEF";
    r.items.forEach((q, i) => {
      out.push(`${i + 1}. **${q.question}**`);
      q.options.forEach((o, j) => out.push(`   - ${letters[j]}) ${o}${j === q.answer ? " ✓" : ""}`));
      if (q.explanation) out.push(`   ${q.explanation}`);
      out.push(`   > "${q.quote}"`);
    });
  } else {
    out.push("| | |", "|---|---|");
    r.items.forEach((f) => out.push(`| **${f.label.replace(/\|/g, "\\|")}** | ${f.value.replace(/\|/g, "\\|")} |`));
  }
  out.push("");
}

export function sessionToMarkdown(s: Session): string {
  const out: string[] = [`# ${s.title}`, ""];
  const docs = docsOf(s);
  if (docs.length === 1) out.push(`Document: **${docs[0].name}**`, "");
  else if (docs.length > 1) out.push("Documents:", ...docs.map((d) => `- **${d.name}**`), "");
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
      out.push(m.study ? `## ${STUDY_LABELS[m.study]}` : `## Q: ${m.text}`, "");
    } else if (m.role === "answer") {
      out.push(m.result.answer, "");
      for (const q of m.result.quotes) {
        const from = docs.length > 1 && q.doc !== undefined && docs[q.doc] ? ` (${docs[q.doc].name})` : "";
        out.push(`> "${q.text}"${from}`, "");
      }
    } else if (m.role === "study") {
      studyToMarkdown(m.result, out);
    } else {
      out.push(`> Error: ${m.text}`, "");
    }
  }
  return out.join("\n");
}
