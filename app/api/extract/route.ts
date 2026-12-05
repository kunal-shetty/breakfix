import { sanitize } from "@/lib/guard";
import { cleanDocText, extractFile, MAX_FILE_BYTES, MAX_TEXT_CHARS, ScannedPdfError, UnsupportedFileError } from "@/lib/extract";
import { rateLimit } from "@/lib/rateLimit";
import type { ExtractResult, ScannedPdfResponse } from "@/lib/types";

export async function POST(request: Request) {
  const limited = await rateLimit(request, "extract");
  if (limited) return limited;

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
    text = await extractFile(new Uint8Array(await file.arrayBuffer()), file.name, file.type);
  } catch (err) {
    if (err instanceof ScannedPdfError) {
      // The browser reads scanned pages itself (renders them and sends each to /api/ocr).
      const body: ScannedPdfResponse = { error: "This PDF is scanned, so its pages need to be read with OCR.", scanned: true, pages: err.pageCount };
      return Response.json(body, { status: 422 });
    }
    const msg = (err as Error).message;
    return Response.json({ error: err instanceof UnsupportedFileError ? msg : `Could not read this file: ${msg}` }, { status: 422 });
  }

  if (form.get("as") === "code") {
    // Code pasted into Word is one paragraph per line, and the Word reader puts a blank line between
    // paragraphs. Undo that, keeping real blank lines (empty paragraphs) and the code's indentation.
    text = sanitize(text).replace(/\r\n?/g, "\n").replace(/[ \t]+\n/g, "\n");
    text = (file.name.toLowerCase().endsWith(".docx") ? text.replace(/\n\n/g, "\n") : text).replace(/^\n+|\s+$/g, "");
    const truncated = text.length > MAX_TEXT_CHARS;
    if (truncated) text = text.slice(0, MAX_TEXT_CHARS);
    const result: ExtractResult = { name: file.name, text, chars: text.length, truncated };
    return Response.json(result);
  }

  // Strip hidden characters (zero-width, direction overrides, tag characters) used to smuggle instructions.
  const cleaned = cleanDocText(text);
  if (!cleaned.text) {
    return Response.json({ error: "No text found in this file." }, { status: 422 });
  }
  const result: ExtractResult = { name: file.name, text: cleaned.text, chars: cleaned.text.length, truncated: cleaned.truncated };
  return Response.json(result);
}
