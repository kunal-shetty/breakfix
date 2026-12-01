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

export interface AskRequest {
  document: string;
  question: string;
  history?: AskTurn[];
}

export interface ExtractResult {
  name: string;
  text: string;
  chars: number;
  truncated: boolean;
}
