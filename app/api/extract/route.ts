import { sanitize } from "@/lib/guard";
import type { ExtractResult } from "@/lib/types";

const MAX_FILE_BYTES = 15 * 1024 * 1024;
// Documents are kept in the browser's localStorage with the chat, so cap the extracted text.
const MAX_TEXT_CHARS = 400_000;

async function extract(file: File): Promise<string> {
  const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
  const buf = new Uint8Array(await file.arrayBuffer());

  if (ext === "pdf" || file.type === "application/pdf") {
    const { extractText, getDocumentProxy } = await import("unpdf");
    const pdf = await getDocumentProxy(buf);
    const { text } = await extractText(pdf, { mergePages: false });
    return text.map((t, i) => `[page ${i + 1}]\n${t.trim()}`).join("\n\n");
  }

  if (ext === "docx") {
    const mammoth = await import("mammoth");
    const { value } = await mammoth.extractRawText({ buffer: Buffer.from(buf) });
    return value;
  }

  if (ext === "txt" || ext === "md" || ext === "markdown" || file.type.startsWith("text/")) {
    return new TextDecoder("utf-8").decode(buf);
  }

  throw new Error("Unsupported file type. Use .txt, .md, .pdf or .docx.");
}

export async function POST(request: Request) {
  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return Response.json({ error: "Expected a multipart form upload." }, { status: 400 });
  }

  const file = form.get("file");
  if (!(file instanceof File)) {
    return Response.json({ error: "No file uploaded." }, { status: 400 });
  }
  if (file.size > MAX_FILE_BYTES) {
    return Response.json({ error: "File is too large (max 15 MB)." }, { status: 413 });
  }

  let text: string;
  try {
    text = await extract(file);
  } catch (err) {
    const msg = (err as Error).message;
    return Response.json(
      { error: msg.startsWith("Unsupported") ? msg : `Could not read this file: ${msg}` },
      { status: 422 },
    );
  }

  // Strip hidden characters (zero-width, direction overrides, tag characters) used to smuggle instructions.
  text = sanitize(text).replace(/\r\n?/g, "\n").replace(/[ \t]+\n/g, "\n");
  if (form.get("as") === "code") {
    // Code pasted into Word is one paragraph per line, and the Word reader puts a blank line between
    // paragraphs. Undo that, keeping real blank lines (empty paragraphs) and the code's indentation.
    text = (file.name.toLowerCase().endsWith(".docx") ? text.replace(/\n\n/g, "\n") : text).replace(/^\n+|\s+$/g, "");
  } else {
    text = text.replace(/\n{3,}/g, "\n\n").trim();
  }
  if (!text) {
    return Response.json(
      { error: "No text found in this file. Scanned PDFs (images only) are not supported." },
      { status: 422 },
    );
  }

  const truncated = text.length > MAX_TEXT_CHARS;
  if (truncated) text = text.slice(0, MAX_TEXT_CHARS);

  const result: ExtractResult = { name: file.name, text, chars: text.length, truncated };
  return Response.json(result);
}
