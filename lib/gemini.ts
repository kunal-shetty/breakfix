// Server-only Gemini client (Google AI Studio API, generateContent with JSON output).

import { GEMINI_MODELS } from "./aiConfig";
import type { ChatMessage } from "./groq";

const BASE = "https://generativelanguage.googleapis.com/v1beta/models";

export function hasGeminiKey(): boolean {
  return !!process.env.GEMINI_API_KEY?.trim();
}

/** Thrown when Gemini can't answer; `status` is the HTTP status (0 for network or empty replies). */
export class GeminiFailure extends Error {
  constructor(public readonly status: number, detail: string) {
    super(detail);
  }
}

/**
 * Sends a JSON-mode request and returns the reply text, trying each model in GEMINI_MODELS in turn when
 * one isn't available to this key (404) or doesn't accept the request (400). Other failures are thrown
 * straight away so the caller can fall back to Groq.
 */
export async function geminiJson(messages: ChatMessage[], temperature: number): Promise<string> {
  const key = process.env.GEMINI_API_KEY?.trim();
  if (!key) throw new GeminiFailure(0, "GEMINI_API_KEY is not set");

  let last: GeminiFailure | null = null;
  for (const model of GEMINI_MODELS) {
    try {
      return await callModel(model, key, messages, temperature);
    } catch (err) {
      if (!(err instanceof GeminiFailure)) throw err;
      last = err;
      if (err.status !== 404 && err.status !== 400) throw err;
      console.error(`gemini: ${model} unavailable (${err.status}), trying the next model`);
    }
  }
  throw last ?? new GeminiFailure(0, "no Gemini model configured");
}

async function callModel(model: string, key: string, messages: ChatMessage[], temperature: number): Promise<string> {
  const system = messages.filter((m) => m.role === "system").map((m) => m.content).join("\n\n");
  const contents = messages
    .filter((m) => m.role !== "system")
    .map((m) => ({ role: m.role === "assistant" ? "model" : "user", parts: [{ text: m.content }] }));

  let res: Response;
  try {
    res = await fetch(`${BASE}/${encodeURIComponent(model)}:generateContent`, {
      method: "POST",
      // the key goes in a header, not the URL, so it never lands in request logs
      headers: { "Content-Type": "application/json", "x-goog-api-key": key },
      body: JSON.stringify({
        ...(system ? { systemInstruction: { parts: [{ text: system }] } } : {}),
        contents,
        generationConfig: { temperature, responseMimeType: "application/json" },
      }),
      signal: AbortSignal.timeout(90_000),
    });
  } catch (err) {
    throw new GeminiFailure(0, `request failed: ${(err as Error).message}`);
  }

  if (!res.ok) throw new GeminiFailure(res.status, (await res.text()).slice(0, 300));

  const data = await res.json();
  const candidate = data?.candidates?.[0];
  const text: string = (candidate?.content?.parts ?? []).map((p: { text?: string }) => p.text ?? "").join("");
  if (!text) {
    // blocked by safety filters, cut off, or empty: let the caller fall back to the other provider
    throw new GeminiFailure(0, `empty reply (finishReason: ${candidate?.finishReason ?? data?.promptFeedback?.blockReason ?? "unknown"})`);
  }
  return text;
}
