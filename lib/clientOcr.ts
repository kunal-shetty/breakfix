"use client";

// OCR in the browser: scanned PDF pages are rendered to JPEGs here (no native canvas needed on the
// server) and each page is sent to /api/ocr, which reads it with Groq's vision model.

import { MAX_OCR_PAGES } from "./aiConfig";

// px: sharp enough for ordinary print, small enough to keep each page to ~2k tokens (the vision model
// has a small per-minute token allowance on Groq's lower tiers)
const PAGE_WIDTH = 1200;
const CONCURRENCY = 2;
const MAX_TRIES = 6;

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Reads one image. When rate limited, waits as told and tries again. */
async function ocr(image: string): Promise<string> {
  for (let attempt = 1; ; attempt++) {
    const res = await fetch("/api/ocr", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ image }),
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok) return String(data.text ?? "");
    if (res.status === 429 && attempt < MAX_TRIES) {
      await sleep(Math.min(Number(res.headers.get("Retry-After")) || 15, 60) * 1000);
      continue;
    }
    throw new Error(data.error || "Couldn't read the page.");
  }
}

/** Scales a photo down to at most `max` px on its longest side and re-encodes it as JPEG. */
async function photoToJpeg(file: File, max = 1500): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, max / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return canvas.toDataURL("image/jpeg", 0.85);
}

export const isImageFile = (f: File) => /^image\/(jpeg|png|webp)$/.test(f.type) || /\.(jpe?g|png|webp)$/i.test(f.name);

/** Reads the text in a photo of a page. */
export async function ocrPhoto(file: File): Promise<string> {
  return (await ocr(await photoToJpeg(file))).trim();
}

/**
 * Reads a scanned PDF page by page. `onProgress` gets (pages done, pages to read). Returns the text with
 * "[page N]" markers, like text PDFs, and whether only the first MAX_OCR_PAGES pages were read.
 */
export async function ocrPdf(file: File, onProgress: (done: number, total: number) => void): Promise<{ text: string; truncated: boolean }> {
  const { getDocumentProxy, renderPageAsImage } = await import("unpdf");
  const pdf = await getDocumentProxy(new Uint8Array(await file.arrayBuffer()));
  const total = Math.min(pdf.numPages, MAX_OCR_PAGES);
  const pages: string[] = new Array(total).fill("");
  let next = 1;
  let done = 0;
  onProgress(0, total);

  async function worker() {
    while (next <= total) {
      const n = next++;
      const image = await renderPageAsImage(pdf, n, { width: PAGE_WIDTH, format: "jpeg", quality: 0.85, toDataURL: true });
      pages[n - 1] = (await ocr(image)).trim();
      onProgress(++done, total);
    }
  }
  await Promise.all(Array.from({ length: Math.min(CONCURRENCY, total) }, worker));

  const text = pages.map((t, i) => `[page ${i + 1}]\n${t}`).join("\n\n");
  return { text, truncated: pdf.numPages > total };
}
