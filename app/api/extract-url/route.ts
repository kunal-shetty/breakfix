import { cleanDocText, extractFile, htmlToText, ScannedPdfError, UnsupportedFileError } from "@/lib/extract";
import { FetchUrlError, fetchPublicUrl } from "@/lib/fetchUrl";
import { rateLimit } from "@/lib/rateLimit";
import type { ExtractResult } from "@/lib/types";

export const maxDuration = 30;

/** A file name for the imported document: the page title, or the last part of the URL. */
function nameFor(url: string, title: string, ext: string): string {
  if (title) return title.slice(0, 120);
  const u = new URL(url);
  const last = decodeURIComponent(u.pathname.split("/").filter(Boolean).pop() ?? "");
  return (last || u.hostname).slice(0, 120) + (ext && !last.toLowerCase().endsWith(ext) ? ext : "");
}

/** POST { url } → ExtractResult. Imports a public web page, PDF, Word or text file from a link. */
export async function POST(request: Request) {
  const limited = await rateLimit(request, "extractUrl");
  if (limited) return limited;

  let body: { url?: string };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON body." }, { status: 400 });
  }
  const raw = String(body.url ?? "").trim();
  if (!raw) return Response.json({ error: "Paste a link first." }, { status: 400 });

  try {
    const file = await fetchPublicUrl(/^https?:\/\//i.test(raw) ? raw : `https://${raw}`);
    const type = file.contentType.split(";")[0].trim();
    let name: string;
    let text: string;

    if (type === "text/html" || type === "application/xhtml+xml" || (!type && /<html[\s>]/i.test(file.body.subarray(0, 2000).toString()))) {
      const charset = file.contentType.match(/charset=([\w-]+)/i)?.[1] ?? "utf-8";
      let html: string;
      try {
        html = new TextDecoder(charset).decode(file.body);
      } catch {
        html = new TextDecoder("utf-8").decode(file.body);
      }
      const page = htmlToText(html);
      name = nameFor(file.url, page.title, "");
      text = page.text;
    } else {
      const ext =
        type === "application/pdf" ? ".pdf" :
        type.includes("wordprocessingml") ? ".docx" :
        type === "text/markdown" ? ".md" :
        type.startsWith("text/") ? ".txt" : "";
      name = nameFor(file.url, "", ext);
      const asName = ext && !name.toLowerCase().endsWith(ext) ? name + ext : name;
      text = await extractFile(new Uint8Array(file.body), asName, type);
    }

    const cleaned = cleanDocText(text);
    if (cleaned.text.length < 50) {
      return Response.json(
        { error: "Couldn't find readable text at that link. If the page needs JavaScript or a login, save it as a PDF and upload it." },
        { status: 422 },
      );
    }
    const result: ExtractResult = { name, text: cleaned.text, chars: cleaned.text.length, truncated: cleaned.truncated };
    return Response.json(result);
  } catch (err) {
    if (err instanceof FetchUrlError || err instanceof UnsupportedFileError) {
      return Response.json({ error: err.message }, { status: 422 });
    }
    if (err instanceof ScannedPdfError) {
      return Response.json({ error: "That PDF is scanned. Download it and upload the file, and its pages will be read with OCR." }, { status: 422 });
    }
    console.error("extract-url failed:", err);
    return Response.json({ error: "Couldn't import that link." }, { status: 502 });
  }
}
