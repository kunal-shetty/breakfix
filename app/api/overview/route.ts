import { cleanDocuments, overviewDocument } from "@/lib/askCore";
import { GroqError, hasGroqKey } from "@/lib/groq";
import { rateLimit } from "@/lib/rateLimit";
import type { DocOverview } from "@/lib/types";

export const maxDuration = 60;

/** POST { name, text, language? } → { summary, questions }: shown when a document is attached. */
export async function POST(request: Request) {
  if (!hasGroqKey()) return Response.json({ error: "GROQ_API_KEY is not set." }, { status: 500 });
  const limited = await rateLimit(request, "overview");
  if (limited) return limited;

  let body: { name?: string; text?: string; language?: string };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON body." }, { status: 400 });
  }
  const [doc] = cleanDocuments([{ name: body.name, text: body.text }]);
  if (!doc) return Response.json({ error: "No document text." }, { status: 400 });

  try {
    const result: DocOverview = await overviewDocument(doc, body.language);
    return Response.json(result);
  } catch (err) {
    const e = err instanceof GroqError ? err : new GroqError("Couldn't summarise the document.", 502);
    return Response.json({ error: e.userMessage }, { status: e.status });
  }
}
