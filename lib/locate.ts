// Finds where an answer's quotes sit in the document text, so the viewer can scroll to and highlight them.
// Matching uses the same normalisation as the server's quote check (lib/doc.ts), so a quote the server
// verified is found here too.

/** Normalised document text plus, for every normalised char, the index of the original char it came from. */
export interface DocIndex {
  norm: string;
  map: number[];
}

const SINGLE = /[‘’‛′]/;
const DOUBLE = /[“”‟″]/;
const DASH = /[‐-―−]/;

function normChar(c: string): string {
  if (SINGLE.test(c)) return "'";
  if (DOUBLE.test(c)) return '"';
  if (DASH.test(c)) return "-";
  if (c === "…") return "...";
  return c.toLowerCase();
}

export function indexDocument(text: string): DocIndex {
  let norm = "";
  const map: number[] = [];
  let lastSpace = true; // drop leading whitespace, like trim()
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (/\s/.test(c)) {
      if (!lastSpace) {
        norm += " ";
        map.push(i);
        lastSpace = true;
      }
      continue;
    }
    lastSpace = false;
    for (const ch of normChar(c)) {
      norm += ch;
      map.push(i);
    }
  }
  return { norm, map };
}

function normalizeQuote(q: string): string {
  return indexDocument(q.trim().replace(/^["'“”]+|["'“”]+$/g, "")).norm.trimEnd();
}

export interface Span {
  start: number;
  end: number;
}

/** Where the quote is in the original text, or null if it can't be found. */
export function locate(index: DocIndex, quote: string): Span | null {
  const q = normalizeQuote(quote);
  if (!q) return null;
  const at = index.norm.indexOf(q);
  if (at < 0) return null;
  return { start: index.map[at], end: index.map[at + q.length - 1] + 1 };
}

export interface Page {
  /** Page number from the PDF, or null for documents without pages. */
  n: number | null;
  /** Offsets of the page's content in the original text (after its "[page N]" marker). */
  start: number;
  end: number;
}

const MARKER = /\[page (\d+)\]\n?/g;

/** PDFs are extracted with "[page N]" markers; other formats come back as one page. */
export function splitPages(text: string): Page[] {
  const marks = [...text.matchAll(MARKER)];
  if (marks.length === 0) return [{ n: null, start: 0, end: text.length }];
  return marks.map((m, i) => ({
    n: Number(m[1]),
    start: m.index + m[0].length,
    end: i + 1 < marks.length ? marks[i + 1].index : text.length,
  }));
}

export function pageAt(pages: Page[], offset: number): number | null {
  for (let i = pages.length - 1; i >= 0; i--) if (offset >= pages[i].start) return pages[i].n;
  return pages[0]?.n ?? null;
}
