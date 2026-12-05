import { askDocuments, cleanDocuments, MAX_QUESTION_CHARS } from "@/lib/askCore";
import { GroqError, hasGroqKey } from "@/lib/groq";
import { sanitize } from "@/lib/guard";
import { rateLimit } from "@/lib/rateLimit";
import type { AskRequest, AskStreamEvent } from "@/lib/types";

export const maxDuration = 60;

// Answers stream back as newline-delimited JSON: { t: "delta", text } while the answer is written, then
// one { t: "result", result } once the quotes are checked (that result is the one to keep: it can turn
// the streamed text into a refusal if no quote is found in the document), or { t: "error", error }.
// Problems with the request itself still come back as ordinary JSON errors with a 4xx status.

export async function POST(request: Request) {
  if (!hasGroqKey()) {
    return Response.json({ error: "GROQ_API_KEY is not set. Add it to .env and restart the server." }, { status: 500 });
  }
  const limited = await rateLimit(request, "ask");
  if (limited) return limited;

  let body: AskRequest;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const documents = cleanDocuments(body.documents, body.document);
  const question = sanitize(String(body.question ?? "")).trim();
  if (documents.length === 0) return Response.json({ error: "Attach a document first." }, { status: 400 });
  if (!question) return Response.json({ error: "Please type a question." }, { status: 400 });
  if (question.length > MAX_QUESTION_CHARS) {
    return Response.json({ error: `Question is too long (max ${MAX_QUESTION_CHARS} characters).` }, { status: 413 });
  }

  // Only earlier *questions* are sent. Earlier answers come from the browser and could be forged into
  // fake assistant turns, so they are left out; the questions are enough to resolve follow-ups.
  const earlierQuestions = (Array.isArray(body.history) ? body.history : []).map((t) => String(t?.question ?? ""));

  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (e: AskStreamEvent) => controller.enqueue(encoder.encode(JSON.stringify(e) + "\n"));
      try {
        const result = await askDocuments({
          documents,
          question,
          earlierQuestions,
          language: body.language,
          retry: body.retry === true,
          onDelta: (text) => send({ t: "delta", text }),
        });
        send({ t: "result", result });
      } catch (err) {
        const e = err instanceof GroqError ? err : new GroqError("The AI service had a problem answering. Please try again.", 502);
        if (!(err instanceof GroqError)) console.error("ask failed:", err);
        send({ t: "error", error: e.userMessage });
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "application/x-ndjson; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Accel-Buffering": "no",
    },
  });
}
