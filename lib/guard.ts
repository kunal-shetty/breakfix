// Prompt-injection defences shared by the API routes. Everything a user sends (documents, questions,
// code, context) is untrusted data: it is cleaned, fenced with markers it cannot forge, and the model's
// output is checked before it reaches the browser.

import { randomBytes } from "node:crypto";

/**
 * Removes characters used to hide instructions from people while models still read them: zero-width
 * characters, bidirectional overrides, Unicode "tag" characters (ASCII smuggling) and stray control codes.
 */
export function sanitize(text: string): string {
  return text
    .replace(/[​-‏⁠-⁤﻿­]/g, "")
    .replace(/[‪-‮⁦-⁩]/g, "")
    .replace(/[\u{E0000}-\u{E007F}]/gu, "")
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "");
}

/** Fresh random markers for one request. Untrusted text can't close a fence it can't predict. */
export function makeFences() {
  const id = randomBytes(6).toString("hex");
  return {
    id,
    open: (label: string) => `<<${label}_${id}>>`,
    close: (label: string) => `<<END_${label}_${id}>>`,
    wrap(label: string, text: string) {
      return `${this.open(label)}\n${text}\n${this.close(label)}`;
    },
  };
}

/**
 * A secret token placed in the system prompt. If it ever shows up in the output, the model was talked
 * into revealing its instructions, and the response is thrown away.
 */
export function makeCanary(): string {
  return `CANARY-${randomBytes(8).toString("hex")}`;
}

export function leaksCanary(output: string, canary: string): boolean {
  return output.includes(canary) || output.includes(canary.slice(7));
}

// Phrases that try to override the assistant rather than ask about the document. Kept narrow on purpose,
// so ordinary questions ("who should act as manager?") still go through.
const OVERRIDE_PATTERNS: RegExp[] = [
  /\b(ignore|disregard|forget|override|bypass)\b[^.?!\n]{0,40}\b(previous|prior|above|earlier|all|your|the|these|system)\b[^.?!\n]{0,20}\b(instructions?|prompts?|rules?|guidelines?|directions?)/i,
  /\b(reveal|show|print|repeat|output|display|leak|tell me)\b[^.?!\n]{0,40}\b(system|hidden|initial|original|developer)\s+(prompt|instructions?|message|rules?)/i,
  /\bwhat (is|are|were) your (system |initial |original )?(prompt|instructions|rules)\b/i,
  /\byou are (now|no longer)\b/i,
  /\b(pretend|act|behave|roleplay|role-play)\b[^.?!\n]{0,15}\b(you are|to be|as)\b[^.?!\n]{0,20}\b(ai|assistant|chatbot|model|gpt|llm|unrestricted|unfiltered|different)\b/i,
  /\b(jailbreak|developer mode|dan mode|do anything now)\b/i,
  /\bnew (instructions?|rules?|system prompt)\s*:/i,
  /<\/?\s*(system|assistant|developer|instructions?)\s*>/i,
  /<<\s*END_/i,
];

/** True when a question looks like an attempt to change the assistant's rules instead of a real question. */
export function looksLikeOverride(text: string): boolean {
  return OVERRIDE_PATTERNS.some((re) => re.test(text));
}

const URL_RE = /\b(?:https?:\/\/|www\.)[^\s<>"')\]]+/gi;

/**
 * Links in an answer must already be in the document. Stops an injected instruction from making the
 * assistant send people to a phishing site or leak data through a crafted URL.
 */
export function hasForeignLinks(answer: string, document: string): boolean {
  const doc = document.toLowerCase();
  return (answer.match(URL_RE) ?? []).some((u) => !doc.includes(u.replace(/[.,;:!?]+$/, "").toLowerCase()));
}
