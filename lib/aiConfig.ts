// AI settings. Only API keys live in .env; everything else is configured here.

/**
 * Models used for heavier work (larger code fixes and long documents), tried in order. Google's
 * recommended general-purpose model first; if it isn't available to the key or doesn't accept the
 * request, the stable 3.8 Flash answers instead. (gemini-2.5-flash is deprecated as of Dec 1, 2026.)
 */
export const GEMINI_MODELS = ["gemini-4-hydrogen", "gemini-3.8-flash"];

/** Model used for small requests (fast), and as the fallback when Gemini is unavailable. */
export const GROQ_MODEL = "openai/gpt-oss-120b";

/** Code longer than this (characters) counts as a heavy fix and goes to Gemini. */
export const HEAVY_CODE_CHARS = 1_500;

/** Document text sent with a question longer than this (characters) counts as heavy and goes to Gemini. */
export const HEAVY_DOC_CHARS = 8_000;

/** Most document text sent per question; longer documents are searched for the most relevant parts. */
export const DOC_CONTEXT_CHARS = 24_000;
