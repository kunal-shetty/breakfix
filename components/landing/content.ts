import { FIX_CODE_ENABLED } from "@/lib/features";

// Landing page copy, shared by the desktop (app/page.tsx) and mobile (app/mobile/page.tsx) landing pages.

export const STATS = [
  { value: "4", label: "file types", note: "PDF, DOCX, TXT, MD" },
  { value: "15 MB", label: "per document", note: "long files are searched" },
  { value: "0", label: "guesses", note: "no quote, no answer" },
  FIX_CODE_ENABLED
    ? { value: "2", label: "modes", note: "ask docs · fix code" }
    : { value: "100%", label: "quoted", note: "every answer cites the file" },
];

export const STEPS = [
  { n: 1, title: "Drop in a document", body: "PDF, Word, Markdown or plain text, up to 15 MB." },
  { n: 2, title: "Ask what you need", body: "Follow-ups work. Long files are searched for the parts that matter." },
  { n: 3, title: "Get quoted answers", body: "Every answer cites the lines it came from, or says it isn't there." },
];

export const RULES = [
  {
    title: "Quotes or nothing",
    body: "The model has to quote your document word for word. The server checks every quote, and an answer with no real quote never reaches you.",
  },
  {
    title: "Says when it doesn't know",
    body: "Ask about something your file doesn't cover and you get a plain \"I couldn't find that in the document\" instead of a guess.",
  },
  {
    title: "Ignores outside knowledge",
    body: "General trivia, coding help and chit-chat are off the table in document mode, even when the model knows the answer.",
  },
];

export const USES = [
  { title: "Students", body: "Ask your lecture notes and readings, and get the exact line to cite." },
  { title: "Teams & HR", body: "Handbooks and policies answered in seconds, with no paraphrasing drift." },
  { title: "Contracts", body: "Find the clause on renewals or notice periods and see its wording." },
  { title: "Research", body: "Pull methods and findings straight out of a paper without skimming." },
  { title: "Manuals & docs", body: "Setup steps and specs from the manual, not from the internet." },
  { title: "Developers", body: "Paste broken code and get every bug explained, plus a full fix." },
].filter((u) => FIX_CODE_ENABLED || u.title !== "Developers");

export const FAQ = [
  {
    q: "Can Docket answer from outside my document?",
    a: "No. In document mode the model is told to use only your file, and the server withholds any answer that doesn't come with a quote it can find in the text.",
  },
  {
    q: "What happens when the answer isn't in the document?",
    a: "You get \"I couldn't find the answer to that in the document.\" If the file only partly covers a question, Docket answers that part and says what's missing.",
  },
  {
    q: "Which files work?",
    a: "PDF, Word (.docx), Markdown and plain text, up to 15 MB. Scanned PDFs that are only images have no text to read, so they aren't supported.",
  },
  {
    q: "Where are my chats kept?",
    a: "In your browser's local storage, with the document text. To answer a question, the relevant parts of the document are sent to the server and the Groq API.",
  },
  {
    q: "How does it handle long documents?",
    a: "Big files are split into chunks, and the ones most relevant to your question are sent along with it. Follow-up questions take the previous question into account.",
  },
  {
    q: "What does fix-code mode do?",
    a: "Paste code in any common language. You get each issue with its line, why it's wrong and how it was fixed, plus the complete corrected code.",
  },
].filter((f) => FIX_CODE_ENABLED || !f.q.includes("fix-code"));

export const FOOTER = [
  {
    title: "Product",
    links: [
      { label: "Open the app", href: "/chat" },
      { label: "Ask a document", href: "/chat?mode=doc" },
      ...(FIX_CODE_ENABLED ? [{ label: "Fix code", href: "/chat?mode=fix" }] : []),
    ],
  },
  {
    title: "Learn",
    links: [
      { label: "How it works", href: "#how" },
      { label: "See it in action", href: "#demo" },
      { label: "Use cases", href: "#uses" },
      { label: "FAQ", href: "#faq" },
    ],
  },
  {
    title: "Project",
    links: [
      { label: "Source on GitHub", href: "https://github.com/kunal-shetty/breakfix" },
      { label: "Strict answers", href: "#strict" },
      { label: "Back to top", href: "#top" },
    ],
  },
];
