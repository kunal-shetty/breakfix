// AI settings. Only API keys live in .env; everything else is configured here.

/** Groq model that answers every request (document questions, overviews, study sets and code fixes). */
export const GROQ_MODEL = "openai/gpt-oss-120b";

/** Groq model that reads images: scanned PDF pages and photos are transcribed with it (OCR). */
export const GROQ_VISION_MODEL = "qwen/qwen3.8-27b";

/** Groq speech-to-text model for voice questions (the mic button and WhatsApp voice notes). */
export const GROQ_TRANSCRIBE_MODEL = "whisper-large-v3-turbo";

/** Most document text sent per question; longer documents are searched for the most relevant parts. */
export const DOC_CONTEXT_CHARS = 24_000;

/** Most documents one chat can hold. They share DOC_CONTEXT_CHARS when a question is asked. */
export const MAX_DOCUMENTS = 5;

/** Most pages of a scanned PDF that are read with OCR. */
export const MAX_OCR_PAGES = 30;

/** Languages an answer can be written in. "auto" answers in the language of the question. */
export const ANSWER_LANGUAGES = [
  "auto", "English", "Hindi", "Marathi", "Gujarati", "Bengali", "Tamil", "Telugu", "Kannada", "Malayalam",
  "Punjabi", "Urdu", "Spanish", "French", "German", "Portuguese", "Arabic", "Japanese", "Chinese",
] as const;
