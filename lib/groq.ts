// Server-only Groq client. Tries GROQ_API_KEY first and silently falls back to GROQ_API_KEY_2 when the
// first key is rate limited, out of quota, rejected or Groq has a server error. Which key answered is
// never exposed to the browser: errors come back as one generic message.

import { GROQ_MODEL } from "./aiConfig";

const GROQ_URL = "https://api.groq.com/openai/v1/chat/completions";

export interface ChatMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

export class GroqError extends Error {
  constructor(
    /** Safe to show to the user. */
    public readonly userMessage: string,
    public readonly status: number,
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

/** Sends a JSON-mode chat completion and returns the message content. */
export async function groqJson(messages: ChatMessage[], temperature: number): Promise<string> {
  const list = keys();
  if (list.length === 0) {
    throw new GroqError("The AI service isn't configured. Set GROQ_API_KEY in .env.local and restart the server.", 500);
  }

  let lastStatus = 0;
  for (let i = 0; i < list.length; i++) {
    let res: Response;
    try {
      res = await fetch(GROQ_URL, {
        method: "POST",
        headers: { Authorization: `Bearer ${list[i]}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          model: GROQ_MODEL,
          temperature,
          response_format: { type: "json_object" },
          messages,
        }),
      });
    } catch (err) {
      // network failure: another key won't help
      console.error("Groq request failed:", (err as Error).message);
      throw new GroqError("Could not reach the AI service. Check your connection and try again.", 502);
    }

    if (res.ok) {
      const data = await res.json();
      return data?.choices?.[0]?.message?.content ?? "";
    }

    lastStatus = res.status;
    // Log for the developer only: key position and status, never the key or Groq's body in the response.
    console.error(`Groq key #${i + 1} failed with ${res.status}:`, (await res.text()).slice(0, 300));
    if (!shouldFallBack(res.status)) break;
  }

  throw new GroqError(
    lastStatus === 429
      ? "The AI service is busy right now. Please try again in a moment."
      : "The AI service had a problem answering. Please try again.",
    502,
  );
}
