import { ocrImage } from "@/lib/extract";
import { GroqError, hasGroqKey } from "@/lib/groq";
import { sanitize } from "@/lib/guard";
import { rateLimit } from "@/lib/rateLimit";

export const maxDuration = 60;

// Groq accepts images up to 4 MB as base64; pages are sent as JPEGs well under that.
const MAX_DATA_URL_CHARS = 4 * 1024 * 1024;

/**
 * POST { image: "data:image/jpeg;base64,…" } → { text }. Reads one scanned page or photo. The browser
 * renders scanned PDF pages to images and sends them here one at a time.
 */
export async function POST(request: Request) {
  if (!hasGroqKey()) return Response.json({ error: "GROQ_API_KEY is not set." }, { status: 500 });
  const limited = await rateLimit(request, "ocr");
  if (limited) return limited;

  let body: { image?: string };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON body." }, { status: 400 });
  }
  const image = String(body.image ?? "");
  if (!/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(image)) {
    return Response.json({ error: "Send a JPEG, PNG or WebP image." }, { status: 400 });
  }
  if (image.length > MAX_DATA_URL_CHARS) return Response.json({ error: "Image is too large." }, { status: 413 });

  try {
    const text = sanitize(await ocrImage(image));
    return Response.json({ text });
  } catch (err) {
    const e = err instanceof GroqError ? err : new GroqError("Couldn't read the text in this image.", 502);
    // Pass Groq's rate limit on, so the browser waits and retries the page.
    const headers = e.status === 429 ? { "Retry-After": String(Math.ceil(e.retryAfter ?? 15)) } : undefined;
    return Response.json({ error: e.userMessage }, { status: e.status, headers });
  }
}
