export type Severity = "error" | "warning" | "suggestion";

export interface CodeIssue {
  line: number | null;
  severity: Severity;
  title: string;
  problem: string;
  why: string;
  fix: string;
}

export interface FixResult {
  language: string;
  summary: string;
  issues: CodeIssue[];
  fixedCode: string;
}

export interface FixRequest {
  code: string;
  language?: string;
  context?: string;
}

/* ---------- Document Q&A ---------- */

export interface DocQuote {
  text: string;
  /** true when the quote was found word-for-word (ignoring case/whitespace) in the document */
  verified: boolean;
  /** Which of the chat's documents it came from (index). Missing on single-document answers saved earlier. */
  doc?: number;
}

export interface AskResult {
  /** false when the document does not contain the answer */
  answerable: boolean;
  answer: string;
  quotes: DocQuote[];
}

export interface AskTurn {
  question: string;
  answer: string;
}

/** One document sent with a request. */
export interface DocInput {
  name: string;
  text: string;
}

export interface AskRequest {
  documents?: DocInput[];
  /** Older clients send one document's text. */
  document?: string;
  question: string;
  history?: AskTurn[];
  /** Language to write the answer in; "auto" or missing answers in the question's language. */
  language?: string;
  /** Asking again for a different answer (regenerate): a little more variety. */
  retry?: boolean;
}

/** Lines of the streamed /api/ask response (newline-delimited JSON). */
export type AskStreamEvent =
  | { t: "delta"; text: string }
  | { t: "result"; result: AskResult }
  | { t: "error"; error: string };

export interface ExtractResult {
  name: string;
  text: string;
  chars: number;
  truncated: boolean;
}

/** /api/extract answers with this (status 422) when a PDF has no text layer and needs OCR. */
export interface ScannedPdfResponse {
  error: string;
  scanned: true;
  pages: number;
}

/** A short summary of a document and questions it can answer, shown when it is attached. */
export interface DocOverview {
  summary: string;
  questions: string[];
}

/* ---------- Study sets ---------- */

export type StudyKind = "flashcards" | "quiz" | "facts";

/** Every item is backed by an exact quote from a document, like an answer. */
export interface StudySource {
  quote: string;
  doc?: number;
}

export interface Flashcard extends StudySource {
  front: string;
  back: string;
}

export interface QuizItem extends StudySource {
  question: string;
  options: string[];
  /** Index of the correct option. */
  answer: number;
  explanation: string;
}

export interface FactItem extends StudySource {
  label: string;
  value: string;
}

export type StudyResult =
  | { kind: "flashcards"; items: Flashcard[] }
  | { kind: "quiz"; items: QuizItem[] }
  | { kind: "facts"; items: FactItem[] };

export interface StudyRequest {
  documents: DocInput[];
  kind: StudyKind;
  language?: string;
}
