// AI settings. Only API keys live in .env; everything else is configured here.

/**
 * Models used for requests with 200+ characters of text, tried in order. Google's
 * recommended general-purpose model first; if it isn't available to the key or doesn't accept the
 * request, the stable 3.8 Flash answers instead. (gemini-2.5-flash is deprecated as of Dec 1, 2026.)
 */
export const GEMINI_MODELS = ["gemini-4-hydrogen", "gemini-3.8-flash"];

/** Model used for simple, short prompts (fast), and as the fallback when Gemini is unavailable. */
export const GROQ_MODEL = "openai/gpt-oss-120b";

/**
 * Requests whose text reaches this many characters go to Gemini; shorter, simple prompts go to Groq.
 * Counted on what the model has to read: code + note when fixing code, question + document text when asking.
 */
export const GEMINI_MIN_CHARS = 200;

/** Most document text sent per question; longer documents are searched for the most relevant parts. */
export const DOC_CONTEXT_CHARS = 24_000;
