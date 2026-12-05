import { cleanDocuments, studyDocuments } from "@/lib/askCore";
import { GroqError, hasGroqKey } from "@/lib/groq";
import { rateLimit } from "@/lib/rateLimit";
import type { StudyKind, StudyRequest } from "@/lib/types";

export const maxDuration = 60;

const KINDS: StudyKind[] = ["flashcards", "quiz", "facts"];

/** POST { documents, kind, language? } → StudyResult. Items without a quote found in a document are dropped. */
export async function POST(request: Request) {
  if (!hasGroqKey()) return Response.json({ error: "GROQ_API_KEY is not set." }, { status: 500 });
  const limited = await rateLimit(request, "study");
  if (limited) return limited;

  let body: StudyRequest;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON body." }, { status: 400 });
  }
  const documents = cleanDocuments(body.documents);
  if (documents.length === 0) return Response.json({ error: "Attach a document first." }, { status: 400 });
  if (!KINDS.includes(body.kind)) return Response.json({ error: "Unknown study type." }, { status: 400 });

  try {
    const result = await studyDocuments(documents, body.kind, body.language);
    if (result.items.length === 0) {
      return Response.json({ error: "Couldn't make that from this document. Try again, or try another type." }, { status: 422 });
    }
    return Response.json(result);
  } catch (err) {
    const e = err instanceof GroqError ? err : new GroqError("Something went wrong. Please try again.", 502);
    return Response.json({ error: e.userMessage }, { status: e.status });
  }
}
