// Picks the model for each request. Heavy work (fixing larger code, questions over long documents)
// goes to Gemini; small work goes to Groq, which is faster for short prompts. If the first choice is
// missing, rate limited or failing, the other provider answers instead. Users only ever see a generic
// message; which provider or key was used shows up in the server log, never in the response.

import { GeminiFailure, geminiJson, hasGeminiKey } from "./gemini";
import { GroqError, groqJson, hasGroqKey, type ChatMessage } from "./groq";

export type Weight = "light" | "heavy";

/** A failure that is safe to show to the user. */
export class LLMError extends Error {
  constructor(
    public readonly userMessage: string,
    public readonly status: number,
  ) {
    super(userMessage);
  }
}

// What counts as "heavy" is set in lib/aiConfig.ts.
export { HEAVY_CODE_CHARS, HEAVY_DOC_CHARS } from "./aiConfig";

export function hasAnyModel(): boolean {
  return hasGeminiKey() || hasGroqKey();
}

type Provider = "gemini" | "groq";

export async function completeJson(messages: ChatMessage[], { temperature, weight }: { temperature: number; weight: Weight }) {
  const preferred: Provider[] = weight === "heavy" ? ["gemini", "groq"] : ["groq", "gemini"];
  const order = preferred.filter((p) => (p === "gemini" ? hasGeminiKey() : hasGroqKey()));
  if (order.length === 0) {
    throw new LLMError("The AI service isn't configured. Add GEMINI_API_KEY or GROQ_API_KEY to .env and restart the server.", 500);
  }

  let rateLimited = false;
  for (const provider of order) {
    const started = Date.now();
    try {
      const text = provider === "gemini" ? await geminiJson(messages, temperature) : await groqJson(messages, temperature);
      if (process.env.NODE_ENV !== "production") console.info(`llm: ${weight} → ${provider} (${Date.now() - started} ms)`);
      return text;
    } catch (err) {
      if (err instanceof GeminiFailure) {
        rateLimited ||= err.status === 429;
        console.error(`llm: gemini failed (${err.status || "no status"}): ${err.message}`);
      } else if (err instanceof GroqError) {
        rateLimited ||= err.userMessage.includes("busy");
        console.error(`llm: groq failed: ${err.userMessage}`);
      } else {
        console.error(`llm: ${provider} failed:`, (err as Error).message);
      }
      // try the next provider
    }
  }

  throw new LLMError(
    rateLimited ? "The AI service is busy right now. Please try again in a moment." : "The AI service had a problem answering. Please try again.",
    502,
  );
}
