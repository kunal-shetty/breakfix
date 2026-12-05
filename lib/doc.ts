// Server-side helpers for document-grounded Q&A.

/** Collapse whitespace, unify quotes/dashes and lowercase, so quotes can be matched against the document. */
export function normalizeForMatch(s: string): string {
  return s
    .replace(/[‘’‛′]/g, "'")
    .replace(/[“”‟″]/g, '"')
    .replace(/[‐-―−]/g, "-")
    .replace(/…/g, "...")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

const STOP = new Set(
  "a an and are as at be been but by can could did do does for from had has have how i if in into is it its me my of on or our so than that the their them then there these they this to was we were what when where which who whom why will with would you your about tell explain describe give list".split(
    " ",
  ),
);

function tokens(s: string): string[] {
  return (s.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? []).filter((t) => t.length > 1 && !STOP.has(t));
}

interface Chunk {
  index: number;
  text: string;
}

/** Split into ~chunkSize-char chunks on paragraph/sentence boundaries, with a little overlap. */
export function chunkDocument(text: string, chunkSize = 1500, overlap = 200): Chunk[] {
  const paras = text.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
  const pieces: string[] = [];
  for (const p of paras) {
    if (p.length <= chunkSize) {
      pieces.push(p);
      continue;
    }
    // Long paragraph: split by sentence, then hard-split anything still too long.
    for (const s of p.split(/(?<=[.!?])\s+/)) {
      for (let i = 0; i < s.length; i += chunkSize) pieces.push(s.slice(i, i + chunkSize));
    }
  }

  const chunks: Chunk[] = [];
  let cur = "";
  for (const piece of pieces) {
    if (cur && cur.length + piece.length + 2 > chunkSize) {
      chunks.push({ index: chunks.length, text: cur });
      cur = cur.slice(-overlap) + "\n\n" + piece;
    } else {
      cur = cur ? cur + "\n\n" + piece : piece;
    }
  }
  if (cur) chunks.push({ index: chunks.length, text: cur });
  return chunks;
}

/**
 * An even spread of the document up to `budget` characters, for tasks about the whole document
 * (summaries, study sets) rather than one question. Returned in document order.
 */
export function sampleDocument(document: string, budget: number): string {
  if (document.length <= budget) return document;
  const chunks = chunkDocument(document);
  const avg = chunks.reduce((n, c) => n + c.text.length, 0) / chunks.length;
  const take = Math.max(1, Math.floor(budget / (avg + 20)));
  const step = chunks.length / take;
  const picked: Chunk[] = [];
  let used = 0;
  for (let i = 0; i < take; i++) {
    const c = chunks[Math.floor(i * step)];
    if (used + c.text.length > budget) break;
    picked.push(c);
    used += c.text.length + 20;
  }
  return picked.map((c) => `[excerpt ${c.index + 1}]\n${c.text}`).join("\n\n");
}

/**
 * Pick the parts of the document most relevant to the query (BM25), up to `budget` characters,
 * returned in document order. If the whole document fits, it is returned as-is.
 */
export function selectContext(document: string, query: string, budget: number): string {
  if (document.length <= budget) return document;

  const chunks = chunkDocument(document);
  const docs = chunks.map((c) => tokens(c.text));
  const N = docs.length;
  const avgLen = docs.reduce((a, d) => a + d.length, 0) / Math.max(N, 1);
  const df = new Map<string, number>();
  for (const d of docs) for (const t of new Set(d)) df.set(t, (df.get(t) ?? 0) + 1);

  const q = [...new Set(tokens(query))];
  const k1 = 1.5;
  const b = 0.75;
  const scored = chunks.map((c, i) => {
    const tf = new Map<string, number>();
    for (const t of docs[i]) tf.set(t, (tf.get(t) ?? 0) + 1);
    let score = 0;
    for (const t of q) {
      const f = tf.get(t);
      if (!f) continue;
      const n = df.get(t) ?? 0;
      const idf = Math.log(1 + (N - n + 0.5) / (n + 0.5));
      score += (idf * (f * (k1 + 1))) / (f + k1 * (1 - b + (b * docs[i].length) / avgLen));
    }
    return { c, score };
  });

  // Highest score first; ties keep document order (so a query with no matches gets the start).
  scored.sort((x, y) => y.score - x.score || x.c.index - y.c.index);
  const picked: Chunk[] = [];
  let used = 0;
  for (const { c } of scored) {
    if (used + c.text.length > budget) continue;
    picked.push(c);
    used += c.text.length + 10;
  }
  picked.sort((x, y) => x.index - y.index);
  return picked.map((c) => `[excerpt ${c.index + 1}]\n${c.text}`).join("\n\n");
}
