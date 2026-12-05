// Server-only Groq client. Tries GROQ_API_KEY first and silently falls back to GROQ_API_KEY_2 when the
// first key is rate limited, out of quota, rejected or Groq has a server error. Which key answered is
// never exposed to the browser: errors come back as one generic message.

import { GROQ_MODEL, GROQ_TRANSCRIBE_MODEL, GROQ_VISION_MODEL } from "./aiConfig";

const GROQ_BASE = "https://api.groq.com/openai/v1";

export interface ChatMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

export class GroqError extends Error {
  constructor(
    /** Safe to show to the user. */
    public readonly userMessage: string,
    public readonly status: number,
    /** Seconds Groq asked us to wait, when rate limited. */
    public readonly retryAfter?: number,
  ) {
    super(userMessage);
  }
}

function keys(): string[] {
  return [process.env.GROQ_API_KEY, process.env.GROQ_API_KEY_2].filter((k): k is string => !!k && k.trim().length > 0);
}

export function hasGroqKey(): boolean {
  return keys().length > 0;
}

/** Worth trying the next key: rate limit, bad/revoked key, or a Groq-side failure. */
const shouldFallBack = (status: number) => status === 429 || status === 401 || status === 403 || status >= 500;

/**
 * Calls Groq with each key in turn until one answers. `send` builds the request for a key (a fresh body
 * each time, since a FormData or stream can't be reused). Returns the first successful response.
 */
async function withKeys(send: (key: string) => Promise<Response>): Promise<Response> {
  const list = keys();
  if (list.length === 0) {
    throw new GroqError("The AI service isn't configured. Set GROQ_API_KEY in .env and restart the server.", 500);
  }

  let lastStatus = 0;
  let retryAfter: number | undefined;
  for (let i = 0; i < list.length; i++) {
    let res: Response;
    try {
      res = await send(list[i]);
    } catch (err) {
      // network failure: another key won't help
      console.error("Groq request failed:", (err as Error).message);
      throw new GroqError("Could not reach the AI service. Check your connection and try again.", 502);
    }
    if (res.ok) return res;

    lastStatus = res.status;
    const wait = Number(res.headers.get("retry-after"));
    if (res.status === 429 && Number.isFinite(wait) && wait > 0) retryAfter = retryAfter === undefined ? wait : Math.min(retryAfter, wait);
    // Log for the developer only: key position and status, never the key or Groq's body in the response.
    console.error(`Groq key #${i + 1} failed with ${res.status}:`, (await res.text()).slice(0, 300));
    if (!shouldFallBack(res.status)) break;
  }

  throw new GroqError(
    lastStatus === 429
      ? "The AI service is busy right now. Please try again in a moment."
      : "The AI service had a problem answering. Please try again.",
    lastStatus === 429 ? 429 : 502,
    lastStatus === 429 ? retryAfter : undefined,
  );
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

const chat = (body: Record<string, unknown>) => (key: string) =>
  fetch(`${GROQ_BASE}/chat/completions`, {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

/** Sends a JSON-mode chat completion and returns the message content. */
export async function groqJson(messages: ChatMessage[], temperature: number): Promise<string> {
  const res = await withKeys(chat({ model: GROQ_MODEL, temperature, response_format: { type: "json_object" }, messages }));
  const data = await res.json();
  return data?.choices?.[0]?.message?.content ?? "";
}

/**
 * Streams a plain-text chat completion. `onDelta` gets each piece of the answer as it arrives (the model's
 * hidden reasoning is not included). Resolves with the whole text.
 */
export async function groqStream(
  messages: ChatMessage[],
  temperature: number,
  onDelta?: (text: string) => void,
): Promise<string> {
  const res = await withKeys(chat({ model: GROQ_MODEL, temperature, stream: true, messages }));
  if (!res.body) return "";

  const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
  let buffer = "";
  let full = "";
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += value;
    // Server-sent events: one "data: {...}" line per chunk, "data: [DONE]" at the end.
    let nl: number;
    while ((nl = buffer.indexOf("\n")) >= 0) {
      const line = buffer.slice(0, nl).trim();
      buffer = buffer.slice(nl + 1);
      if (!line.startsWith("data:")) continue;
      const payload = line.slice(5).trim();
      if (payload === "[DONE]") continue;
      try {
        const piece: string = JSON.parse(payload)?.choices?.[0]?.delta?.content ?? "";
        if (piece) {
          full += piece;
          onDelta?.(piece);
        }
      } catch {
        // a malformed chunk is skipped
      }
    }
  }
  return full;
}

/** Asks the vision model about one image (a data: URL). Returns its text reply. */
export async function groqVision(prompt: string, imageDataUrl: string): Promise<string> {
  // The vision model has a small per-minute token allowance on Groq's lower tiers (a few pages a
  // minute), so when it is rate limited, wait as asked and try again a couple of times.
  for (let attempt = 0; ; attempt++) {
    try {
      return await visionOnce(prompt, imageDataUrl);
    } catch (err) {
      const wait = err instanceof GroqError && err.status === 429 ? (err.retryAfter ?? 10) : null;
      if (wait === null || attempt >= 2 || wait > 25) throw err;
      await sleep(wait * 1000 + 250);
    }
  }
}

async function visionOnce(prompt: string, imageDataUrl: string): Promise<string> {
  const res = await withKeys(
    chat({
      model: GROQ_VISION_MODEL,
      temperature: 0,
      messages: [
        {
          role: "user",
          content: [
            { type: "text", text: prompt },
            { type: "image_url", image_url: { url: imageDataUrl } },
          ],
        },
      ],
    }),
  );
  const data = await res.json();
  return data?.choices?.[0]?.message?.content ?? "";
}

/** Turns speech into text. */
export async function groqTranscribe(audio: Blob, filename: string): Promise<string> {
  const res = await withKeys((key) => {
    const form = new FormData();
    form.append("file", audio, filename);
    form.append("model", GROQ_TRANSCRIBE_MODEL);
    form.append("response_format", "json");
    return fetch(`${GROQ_BASE}/audio/transcriptions`, {
      method: "POST",
      headers: { Authorization: `Bearer ${key}` },
      body: form,
    });
  });
  const data = await res.json();
  return String(data?.text ?? "").trim();
}
