// Server-only: Docket on WhatsApp. People send a document (PDF, Word, text) or photos of pages, then ask
// questions and get answers quoted from it, like in the app. Voice notes are transcribed and treated as
// questions. Each phone number has its own chat, kept in lib/kv.ts for a week.

import { askDocuments, overviewDocument, studyDocuments } from "../askCore";
import { MAX_DOCUMENTS, ANSWER_LANGUAGES } from "../aiConfig";
import { cleanDocText, extractFile, isImage, MAX_FILE_BYTES, ocrImage, ScannedPdfError, UnsupportedFileError } from "../extract";
import { GroqError, groqTranscribe } from "../groq";
import { sanitize } from "../guard";
import { kvDel, kvGet, kvSet, kvSetOnce } from "../kv";
import { indexDocument, locate, pageAt, splitPages } from "../locate";
import { checkLimit } from "../rateLimit";
import type { AskResult, DocInput, StudyKind, StudyResult } from "../types";
import { downloadMedia, markReadWithTyping, sendText, WhatsAppError } from "./client";

const CHAT_TTL = 7 * 24 * 3600;
/** All documents of one WhatsApp chat together. Kept smaller than in the app: it is stored server-side. */
const MAX_CHAT_CHARS = 300_000;
const MAX_WA_DOCS = Math.min(3, MAX_DOCUMENTS);
const PHOTOS_NAME = "Photos";

interface WaChat {
  documents: (DocInput & { truncated?: boolean })[];
  /** Earlier questions, for follow-ups. */
  questions: string[];
  /** Suggested questions, so "1", "2"… ask them. */
  suggestions: string[];
  language: string;
  /** Correct options of the last quiz, revealed by "answers". */
  quizAnswers?: string[];
}

const emptyChat = (): WaChat => ({ documents: [], questions: [], suggestions: [], language: "auto" });
const chatKey = (from: string) => `wa:chat:${from}`;
const loadChat = async (from: string) => ({ ...emptyChat(), ...((await kvGet<WaChat>(chatKey(from))) ?? {}) });
const saveChat = (from: string, chat: WaChat) => kvSet(chatKey(from), chat, CHAT_TTL);

/** The parts of a Cloud API message this bot reads. */
export interface IncomingMessage {
  id: string;
  from: string;
  type: string;
  text?: { body?: string };
  document?: { id: string; filename?: string; mime_type?: string; caption?: string };
  image?: { id: string; mime_type?: string; caption?: string };
  audio?: { id: string; mime_type?: string; voice?: boolean };
  interactive?: { button_reply?: { title?: string }; list_reply?: { title?: string } };
}

const HELP = `*Docket* answers questions about your documents, and quotes the exact lines it used. 📄

*1.* Send a PDF, Word or text file, or photos of the pages.
*2.* Ask anything about it. Type, or send a voice note 🎤.

Commands:
• *summary*: what the document is about
• *flashcards*, *quiz* or *facts*: study sets
• *docs*: your documents · *new*: start over
• *lang hindi* (or any language): answer in it · *lang auto*: undo

Answers come only from your documents. If it isn't in there, I'll say so.`;

/** **bold** → *bold*, and markdown headings → bold lines: WhatsApp's own formatting. */
const toWhatsApp = (s: string) => s.replace(/\*\*(.+?)\*\*/g, "*$1*").replace(/^#{1,6}\s+(.+)$/gm, "*$1*");

function sourceLabel(chat: WaChat, quote: string, doc: number | undefined): string {
  const d = chat.documents[doc ?? 0];
  if (!d) return "";
  const span = locate(indexDocument(d.text), quote);
  const page = span ? pageAt(splitPages(d.text), span.start) : null;
  const parts = [chat.documents.length > 1 ? d.name : "", page !== null ? `p. ${page}` : ""].filter(Boolean);
  return parts.length ? ` _(${parts.join(", ")})_` : "";
}

function formatAnswer(chat: WaChat, result: AskResult): string {
  if (!result.answerable) {
    return `${result.answer}\n\n_Answers come only from your document. Try rephrasing, or ask about something it covers. Send *summary* for ideas._`;
  }
  const quotes = result.quotes.slice(0, 4).map((q) => `> “${q.text}”${sourceLabel(chat, q.text, q.doc)}`);
  return [toWhatsApp(result.answer), quotes.length ? `📄 *From the document:*\n${quotes.join("\n")}` : ""].filter(Boolean).join("\n\n");
}

function formatStudy(chat: WaChat, result: StudyResult): { text: string; quizAnswers?: string[] } {
  if (result.kind === "flashcards") {
    const cards = result.items.map((c, i) => `*${i + 1}. ${c.front}*\n${c.back}`);
    return { text: `🗂️ *Flashcards*\n\n${cards.join("\n\n")}` };
  }
  if (result.kind === "quiz") {
    const letters = "ABCDEF";
    const qs = result.items.map((q, i) => `*${i + 1}. ${q.question}*\n${q.options.map((o, j) => `${letters[j]}) ${o}`).join("\n")}`);
    const answers = result.items.map(
      (q, i) => `*${i + 1}.* ${letters[q.answer]}) ${q.options[q.answer]}${q.explanation ? `: ${q.explanation}` : ""}\n> “${q.quote}”${sourceLabel(chat, q.quote, q.doc)}`,
    );
    return { text: `📝 *Quiz*\n\n${qs.join("\n\n")}\n\n_Send *answers* to check yourself._`, quizAnswers: answers };
  }
  const facts = result.items.map((f) => `• *${f.label}:* ${f.value}`);
  return { text: `📌 *Key facts*\n\n${facts.join("\n")}` };
}

const totalChars = (chat: WaChat) => chat.documents.reduce((n, d) => n + d.text.length, 0);

async function suggestFor(from: string, chat: WaChat, doc: DocInput): Promise<string> {
  try {
    const o = await overviewDocument(doc, chat.language);
    chat.suggestions = o.questions;
    await saveChat(from, chat);
    const qs = o.questions.map((q, i) => `*${i + 1}.* ${q}`).join("\n");
    return [o.summary, qs ? `Try asking (reply with a number):\n${qs}` : ""].filter(Boolean).join("\n\n");
  } catch {
    return "";
  }
}

async function addDocument(from: string, chat: WaChat, doc: DocInput & { truncated?: boolean }): Promise<string> {
  // Photos sent one after another become pages of one "Photos" document.
  const last = chat.documents.at(-1);
  if (doc.name === PHOTOS_NAME && last?.name === PHOTOS_NAME) {
    const pageNo = (last.text.match(/\[page \d+\]/g)?.length ?? 0) + 1;
    last.text += `\n\n[page ${pageNo}]\n${doc.text}`;
    chat.questions = [];
    await saveChat(from, chat);
    return `📸 Added page ${pageNo} to your photos. Send more pages, or ask a question.`;
  }

  if (chat.documents.length >= MAX_WA_DOCS) {
    return `You already have ${MAX_WA_DOCS} documents in this chat. Send *new* to start over with this one.`;
  }
  if (totalChars(chat) + doc.text.length > MAX_CHAT_CHARS) {
    if (chat.documents.length === 0) doc.text = doc.text.slice(0, MAX_CHAT_CHARS);
    else return "That's more text than this chat can hold together with your other documents. Send *new* to start over with just this one.";
  }

  const text = doc.name === PHOTOS_NAME ? `[page 1]\n${doc.text}` : doc.text;
  chat.documents.push({ ...doc, text });
  chat.questions = [];
  await saveChat(from, chat);

  const many = chat.documents.length > 1;
  const head = `✅ Got *${doc.name}*${doc.truncated ? " (only the first part, it's very long)" : ""}.${many ? ` You now have ${chat.documents.length} documents: ask about any of them, or compare them.` : ""}`;
  const overview = doc.name === PHOTOS_NAME ? "" : await suggestFor(from, chat, { name: doc.name, text });
  return [head, overview || "Ask me anything about it."].join("\n\n");
}

async function handleFile(from: string, chat: WaChat, mediaId: string, filename: string, mime: string): Promise<string> {
  let media;
  try {
    media = await downloadMedia(mediaId, MAX_FILE_BYTES);
  } catch (err) {
    if (err instanceof WhatsAppError && err.status === 413) return "That file is too large. The limit is 15 MB.";
    throw err;
  }

  if (isImage(filename, media.mimeType || mime)) {
    if ((await checkLimit(`wa:${from}`, "ocr")) !== null) return "You're sending pages a bit fast. Wait a minute and try again.";
    const type = (media.mimeType || mime || "image/jpeg").split(";")[0];
    const text = await ocrImage(`data:${type};base64,${Buffer.from(media.data).toString("base64")}`);
    const cleaned = cleanDocText(text);
    if (cleaned.text.length < 10) return "I couldn't find any text in that photo. Try a sharper, well-lit photo taken straight on.";
    return addDocument(from, chat, { name: PHOTOS_NAME, text: cleaned.text });
  }

  try {
    const text = await extractFile(media.data, filename, media.mimeType || mime);
    const cleaned = cleanDocText(text);
    if (!cleaned.text) return "I couldn't find any text in that file.";
    return addDocument(from, chat, { name: filename, text: cleaned.text, truncated: cleaned.truncated });
  } catch (err) {
    if (err instanceof ScannedPdfError) {
      return "That PDF is scanned (its pages are pictures). Send photos of the pages instead, and I'll read them. 📸";
    }
    if (err instanceof UnsupportedFileError) return "I can read PDF, Word (.docx), text and Markdown files, and photos of pages.";
    throw err;
  }
}

async function handleQuestion(from: string, chat: WaChat, question: string): Promise<string> {
  if (chat.documents.length === 0) {
    return "Send me a document first (PDF, Word or text, or photos of the pages), then ask about it. Send *help* to see what I can do.";
  }
  if ((await checkLimit(`wa:${from}`, "ask")) !== null) return "You're asking a bit fast. Wait a minute and try again.";

  const result = await askDocuments({
    documents: chat.documents,
    question,
    earlierQuestions: chat.questions,
    language: chat.language,
  });
  chat.questions = [...chat.questions, question].slice(-4);
  await saveChat(from, chat);
  return formatAnswer(chat, result);
}

async function handleStudy(from: string, chat: WaChat, kind: StudyKind): Promise<string> {
  if (chat.documents.length === 0) return "Send me a document first, then I can make that from it.";
  if ((await checkLimit(`wa:${from}`, "study")) !== null) return "Wait a minute and try again.";
  const result = await studyDocuments(chat.documents, kind, chat.language);
  if (result.items.length === 0) return "I couldn't make that from this document. Try another one: *flashcards*, *quiz* or *facts*.";
  const { text, quizAnswers } = formatStudy(chat, result);
  chat.quizAnswers = quizAnswers;
  await saveChat(from, chat);
  return text;
}

async function handleText(from: string, chat: WaChat, raw: string): Promise<string> {
  const text = sanitize(raw).trim().slice(0, 2_000);
  const cmd = text.toLowerCase().replace(/[!.?]+$/, "").trim();

  if (["hi", "hello", "hey", "help", "menu", "start", "/start", "/help"].includes(cmd)) return HELP;
  if (["new", "reset", "clear", "start over", "/new"].includes(cmd)) {
    await kvDel(chatKey(from));
    return "🧹 Cleared. Send a new document whenever you're ready.";
  }
  if (cmd === "docs" || cmd === "documents") {
    if (chat.documents.length === 0) return "No documents yet. Send me one!";
    return `📚 Your documents:\n${chat.documents.map((d, i) => `*${i + 1}.* ${d.name} (${Math.round(d.text.length / 1000)}k characters)`).join("\n")}`;
  }
  if (cmd === "summary" || cmd === "summarise" || cmd === "summarize" || cmd === "overview") {
    if (chat.documents.length === 0) return "Send me a document first.";
    const parts = [];
    for (const d of chat.documents) parts.push((chat.documents.length > 1 ? `*${d.name}*\n` : "") + ((await suggestFor(from, chat, d)) || "I couldn't summarise this one."));
    return parts.join("\n\n");
  }
  if (cmd === "flashcards" || cmd === "cards") return handleStudy(from, chat, "flashcards");
  if (cmd === "quiz" || cmd === "test me") return handleStudy(from, chat, "quiz");
  if (cmd === "facts" || cmd === "key facts") return handleStudy(from, chat, "facts");
  if (cmd === "answers") {
    return chat.quizAnswers?.length ? `✅ *Answers*\n\n${chat.quizAnswers.join("\n\n")}` : "There's no quiz to check yet. Send *quiz* to get one.";
  }
  const lang = cmd.match(/^(?:lang|language)\s+(.+)$/)?.[1];
  if (lang) {
    const match = ANSWER_LANGUAGES.find((l) => l.toLowerCase() === lang.trim());
    if (!match) return `I can answer in: ${ANSWER_LANGUAGES.filter((l) => l !== "auto").join(", ")}. Or *lang auto* to answer in the language you ask in.`;
    chat.language = match;
    await saveChat(from, chat);
    return match === "auto" ? "OK, I'll answer in the language you ask in." : `OK, I'll answer in ${match}. Quotes stay exactly as written in the document.`;
  }
  // "1", "2"… ask a suggested question.
  const n = Number(cmd);
  if (Number.isInteger(n) && n >= 1 && n <= chat.suggestions.length) return handleQuestion(from, chat, chat.suggestions[n - 1]);

  return handleQuestion(from, chat, text);
}

/** Handles one incoming WhatsApp message and sends the reply. Never throws. */
export async function handleIncoming(msg: IncomingMessage): Promise<void> {
  const from = msg.from;
  try {
    // Meta retries webhooks: answer each message once.
    if (!(await kvSetOnce(`wa:seen:${msg.id}`, 24 * 3600))) return;
    void markReadWithTyping(msg.id);
    const chat = await loadChat(from);

    let reply: string;
    switch (msg.type) {
      case "text":
        reply = await handleText(from, chat, msg.text?.body ?? "");
        break;
      case "interactive":
        reply = await handleText(from, chat, msg.interactive?.button_reply?.title ?? msg.interactive?.list_reply?.title ?? "");
        break;
      case "document":
        reply = await handleFile(from, chat, msg.document!.id, sanitize(msg.document!.filename ?? "document"), msg.document!.mime_type ?? "");
        if (msg.document!.caption?.trim()) reply += "\n\n" + (await handleQuestion(from, await loadChat(from), msg.document!.caption));
        break;
      case "image":
        reply = await handleFile(from, chat, msg.image!.id, "photo.jpg", msg.image!.mime_type ?? "image/jpeg");
        if (msg.image!.caption?.trim()) reply += "\n\n" + (await handleQuestion(from, await loadChat(from), msg.image!.caption));
        break;
      case "audio": {
        if ((await checkLimit(`wa:${from}`, "transcribe")) !== null) {
          reply = "Wait a minute and try again.";
          break;
        }
        const media = await downloadMedia(msg.audio!.id, 10 * 1024 * 1024);
        const type = (media.mimeType || msg.audio!.mime_type || "audio/ogg").split(";")[0];
        const ext = type.includes("ogg") ? "ogg" : type.includes("mpeg") ? "mp3" : type.includes("mp4") || type.includes("m4a") ? "m4a" : "ogg";
        const heard = sanitize(await groqTranscribe(new Blob([media.data as BlobPart], { type }), `voice.${ext}`));
        if (!heard) {
          reply = "I couldn't make out that voice note. Try again, or type your question.";
          break;
        }
        reply = `🎤 _${heard}_\n\n${await handleText(from, chat, heard)}`;
        break;
      }
      default:
        reply = "I can read documents, photos of pages, text and voice notes. Send *help* to see what I can do.";
    }
    await sendText(from, reply);
  } catch (err) {
    console.error("whatsapp: failed to handle message:", err instanceof Error ? err.message : err);
    const sorry =
      err instanceof GroqError ? err.userMessage :
      err instanceof WhatsAppError && err.status !== 413 ? "I couldn't get that file from WhatsApp. Please send it again." :
      "Sorry, something went wrong. Please try again.";
    await sendText(from, sorry).catch(() => {});
  }
}
