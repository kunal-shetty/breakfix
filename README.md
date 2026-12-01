# Docket: read it, quote it

A pixel-art chatbot on **Groq** with two modes, in light or dark.

Watch the demo: [`demo/docket-demo.mp4`](demo/docket-demo.mp4). It was recorded with Playwright by `demo/record.mjs`, using `demo/remote-work-policy.pdf` as the sample document.

## Ask a document

Upload a **PDF, DOCX, TXT or Markdown** file and ask questions. Answers come **strictly from that document**:

- the model is instructed to use only the document and to refuse anything it doesn't cover (general knowledge, coding help, chit-chat)
- every answer must include word-for-word quotes, and the server checks each quote against the document. Answers with no matching quote are replaced with "I couldn't find the answer to that in the document."
- long documents are split into chunks and the most relevant ones (BM25 keyword search) are sent, up to `DOC_CONTEXT_CHARS`
- the document stays in your browser with the chat (localStorage); scanned image-only PDFs aren't supported

## Fix code

Paste broken code (Python or anything else). The app sends it to an LLM on **Groq**, which returns:

- a short summary of what was wrong
- every issue, with line number, severity, **what** is wrong, **why**, and **how** it was fixed
- the **complete fixed code** (with a copy button)

Buggy lines are highlighted in your original snippet.

## Setup

```bash
npm install
cp .env.example .env.local   # then put your key in GROQ_API_KEY
npm run dev
```

Get a key at https://console.groq.com/keys. Change the model with `GROQ_MODEL` (default `openai/gpt-oss-120b`).

The pixel effects (petals, shooting stars) come from [pixelfx](https://github.com/patch-gg/pixelfx) (MIT).

## Structure (App Router, file-based routing)

```
app/
  layout.tsx           root layout
  page.tsx             "/"  → pixel-art landing page
  chat/page.tsx        "/chat" → chat UI
  api/fix/route.ts     POST /api/fix → calls Groq, returns structured JSON
  api/extract/route.ts POST /api/extract → PDF/DOCX/TXT/MD upload → plain text
  api/ask/route.ts     POST /api/ask → document-grounded answer with verified quotes
components/
  Chat.tsx             chat state, mode switch, message list
  Composer.tsx         code input
  DocComposer.tsx      document upload + question input
  FixResultView.tsx    summary / issues / fixed code
  AnswerView.tsx       answer + supporting quotes
  CodeBlock.tsx        line-numbered code with copy + highlight
  PixelFx.tsx          plays a pixelfx effect on a canvas
  DocketMark.tsx       the pixel-art page logo
  landing/pixels.tsx   pixel clouds, trees, hearts (SVG, server-rendered)
  landing/Fx.tsx       picks pixelfx effects by name for server components
lib/doc.ts             chunking + BM25 retrieval, quote matching
lib/sessions.ts        chats in localStorage
lib/types.ts           shared types
types/pixelfx.d.ts     types for pixelfx
```
