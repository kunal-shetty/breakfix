// AI settings. Only API keys live in .env; everything else is configured here.

/** Model used for heavier work: larger code fixes and long documents. */
export const GEMINI_MODEL = "gemini-2.5-flash";

/** Model used for small requests (fast), and as the fallback when Gemini is unavailable. */
export const GROQ_MODEL = "openai/gpt-oss-120b";

/** Code longer than this (characters) counts as a heavy fix and goes to Gemini. */
export const HEAVY_CODE_CHARS = 1_500;

/** Document text sent with a question longer than this (characters) counts as heavy and goes to Gemini. */
export const HEAVY_DOC_CHARS = 8_000;

/** Most document text sent per question; longer documents are searched for the most relevant parts. */
export const DOC_CONTEXT_CHARS = 24_000;
