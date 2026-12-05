import { GroqError, groqTranscribe, hasGroqKey } from "@/lib/groq";
import { sanitize } from "@/lib/guard";
import { rateLimit } from "@/lib/rateLimit";

export const maxDuration = 60;

const MAX_AUDIO_BYTES = 10 * 1024 * 1024;

/** POST multipart { audio } → { text }. Voice questions from the mic button. */
export async function POST(request: Request) {
  if (!hasGroqKey()) return Response.json({ error: "GROQ_API_KEY is not set." }, { status: 500 });
  const limited = await rateLimit(request, "transcribe");
  if (limited) return limited;

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return Response.json({ error: "Expected a multipart form upload." }, { status: 400 });
  }
  const audio = form.get("audio");
  if (!(audio instanceof File) || audio.size === 0) return Response.json({ error: "No recording received." }, { status: 400 });
  if (audio.size > MAX_AUDIO_BYTES) return Response.json({ error: "Recording is too long." }, { status: 413 });
  if (!/^(audio|video)\//.test(audio.type)) return Response.json({ error: "That isn't an audio recording." }, { status: 415 });

  try {
    const text = sanitize(await groqTranscribe(audio, audio.name || "question.webm"));
    if (!text) return Response.json({ error: "Couldn't hear anything. Try again a little closer to the mic." }, { status: 422 });
    return Response.json({ text });
  } catch (err) {
    const e = err instanceof GroqError ? err : new GroqError("Couldn't transcribe the recording.", 502);
    return Response.json({ error: e.userMessage }, { status: e.status });
  }
}
