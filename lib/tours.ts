import type { TourStep } from "@/components/Tour";
import { FIX_CODE_ENABLED } from "./features";

// Steps about fix-code mode, left out of the tours while it is hidden (lib/features.ts).
const FIX_TARGETS = new Set(["modes", "composer", "lang", "context", "attach", "send", "examples", "m-modes", "m-code", "m-lang", "m-send"]);
const forFeatures = (steps: TourStep[]) => (FIX_CODE_ENABLED ? steps : steps.filter((s) => !s.target || !FIX_TARGETS.has(s.target)));

// The guided tours. Each step points at an element with a matching data-tour attribute; steps whose
// element isn't on screen are skipped, so a tour still works when part of the UI is hidden.

export const DESKTOP_CHAT_TOUR: TourStep[] = forFeatures([
  {
    target: null,
    title: "Welcome to Docket",
    body: "A quick tour of the buttons. It takes under a minute, and you can replay it from the ? button.",
  },
  {
    target: "modes",
    title: "Pick a mode",
    body: "Fix code reviews and repairs broken code. Ask a document answers questions using only a file you give it.",
    action: "mode:fix",
  },
  { target: "composer", title: "Paste your code", body: "Paste the broken code here, or drop a code file onto the box." },
  { target: "lang", title: "Language", body: "Leave it on auto-detect, or pick the language if the guess is wrong." },
  { target: "context", title: "Add context", body: "Say what the code should do, or paste the error message you got. It helps find the real bug." },
  { target: "attach", title: "Load a file", body: "Open a code file or a Word (.docx) document instead of pasting." },
  { target: "send", title: "Fix it", body: "Send the code. Ctrl + Enter works too. You get every issue explained and the complete fixed code." },
  { target: "examples", title: "Try an example", body: "Not sure what to paste? These load a buggy snippet so you can see what Docket does." },
  {
    target: "doc-drop",
    title: "Ask a document",
    body: "In document mode, drop a PDF, Word, Markdown or text file here, or click to choose one.",
    action: "mode:doc",
  },
  {
    target: "doc-toggle",
    title: "Show the document",
    body: "Opens your file beside the chat. Each answer scrolls it to the page the quote came from.",
  },
  { target: "new-chat", title: "New chat", body: "Start fresh. Your other chats stay saved in this browser." },
  { target: "search", title: "Find old chats", body: "Search your chats by title, code or question." },
  { target: "theme", title: "Light or dark", body: "Switch themes. Docket remembers your choice." },
  {
    target: "help",
    title: "That's it",
    body: "Replay this tour anytime from the ? button.",
    action: "mode:fix",
  },
]);

export const MOBILE_CHAT_TOUR: TourStep[] = forFeatures([
  {
    target: null,
    title: "Welcome to Docket",
    body: "A quick tour of the buttons. Replay it anytime from the ? button at the top.",
  },
  {
    target: "m-modes",
    title: "Pick a mode",
    body: "Fix code repairs broken code. Ask a document answers only from a file you give it.",
    action: "mode:fix",
  },
  { target: "m-code", title: "Paste your code", body: "Paste the broken code here." },
  { target: "m-lang", title: "Language", body: "Leave it on auto-detect, or pick the language yourself." },
  { target: "m-send", title: "Send", body: "Tap to get every bug explained and the complete fixed code." },
  {
    target: "m-upload",
    title: "Ask a document",
    body: "In document mode, tap here to choose a PDF, Word, Markdown or text file.",
    action: "mode:doc",
  },
  {
    target: "m-view-doc",
    title: "See the source",
    body: "Opens your document. Tapping a quote's page button in an answer jumps straight to it.",
  },
  { target: "m-history", title: "Your chats", body: "Find, open or delete earlier chats." },
  { target: "m-new", title: "New chat", body: "Start a fresh chat in the current mode." },
  { target: "m-theme", title: "Light or dark", body: "Switch themes. Docket remembers your choice." },
  { target: "help", title: "That's it", body: "Replay this tour anytime from here.", action: "mode:fix" },
]);
