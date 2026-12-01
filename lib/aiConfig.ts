// AI settings. Only API keys live in .env; everything else is configured here.

/** Groq model that answers every request (document questions and code fixes). */
export const GROQ_MODEL = "openai/gpt-oss-120b";

/** Most document text sent per question; longer documents are searched for the most relevant parts. */
export const DOC_CONTEXT_CHARS = 24_000;
