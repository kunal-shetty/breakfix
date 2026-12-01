# Docket — Read it, Quote it

**A pixel-art AI workspace on [Groq](https://groq.com/) with two focused modes: strictly grounded document Q&A with verified word-for-word citations, and multi-language code debugging with line-by-line explanations.**

Built with Next.js 16 (App Router), React 19, Tailwind CSS v4, and [`pixelfx`](https://github.com/patch-gg/pixelfx) in both **Dark** (shooting stars) and **Light** (cherry blossoms) themes.

[Features](#features) · [Demo](#demo) · [How Grounding & Security Work](#how-grounding--security-work) · [Quick Start](#quick-start) · [Configuration](#configuration) · [API Reference](#api-reference) · [Project Structure](#project-structure)

---

## Demo

[![Watch the Docket demo](public/docket-demo-poster.jpg)](public/docket-demo.mp4)

> Watch the full walkthrough: [`public/docket-demo.mp4`](public/docket-demo.mp4) — showcasing the landing page, PDF upload & cited Q&A, off-topic refusal, light/dark theme switching, and code debugging.

---

## Features

### 1. Ask a Document (`/chat?mode=doc`)

Upload a **PDF, DOCX, TXT, or Markdown** file (up to **15 MB**) and ask questions in plain language:

- **Strict Grounding (Zero Guessing):** The model is instructed to rely *exclusively* on your file and refuse general knowledge, coding help, or chit-chat.
- **Server-Verified Quotes:** Every answer must include exact word-for-word quotes (up to 6). The server normalizes whitespace, smart quotes, dashes, and ellipses to verify each quote against the document text. If no quote matches verbatim, the response is replaced with:
  > *"I couldn't find the answer to that in the document."*
- **Side-by-Side Document Viewer:** Opens beside the conversation (`DocViewer`), splits PDFs by page, highlights the source passages for the active answer, and lets you click any citation chip (`p. N →` / `show →`) to scroll directly to the matching text.
- **Long-Document Search (BM25):** Documents exceeding `DOC_CONTEXT_CHARS` in `lib/aiConfig.ts` (default `24,000`) are split into ~1,500-character overlapping chunks on paragraph and sentence boundaries, then ranked via **BM25** using both your current question and the previous question for follow-up resolution.
- **Local Browser Storage:** Extracted text (up to 400,000 characters) and chat history stay in your browser's `localStorage` (`code-fixer.sessions.v1`, up to 100 sessions). *Scanned image-only PDFs are detected and rejected since OCR is not performed.*

### 2. Fix Code (`/chat?mode=fix`)

Paste broken code, drag-and-drop a file, or try one of the 3 built-in example snippets:

- **12 Languages + Auto-Detect:** Supports Python, JavaScript, TypeScript, Java, C, C++, C#, Go, Rust, PHP, Ruby, SQL, or automatic detection.
- **Structured Review:** Returns a plain-English summary with severity counts (`error`, `warning`, `suggestion`) and an ordered list of issues detailing:
  - **Line number** (also highlighted directly on your original code block)
  - **Problem** — what is wrong
  - **Why** — why it fails or misbehaves at runtime
  - **Fix** — how it was resolved
- **Complete Fixed Code:** Outputs the full corrected snippet (never a partial diff) with a one-click **copy** button.
- **Optional Context & Shortcuts:** Attach an error message or goal via **context**, press `Tab` to indent by 4 spaces, and hit `Ctrl + Enter` (`Cmd + Enter` on macOS) to submit.

### 3. Workspace, Mobile & Polish

- **Phone-First Mobile UI (`/mobile` & `/mobile/chat`):** Dedicated single-column mobile experience with bottom sheets for chat history and document viewing, a segmented mode switch, 44px+ tap targets, and safe-area-aware layouts.
- **Interactive Guided Tour:** First-visit spotlight tour (`Tour.tsx`) that highlights controls across desktop and mobile chat, replayable anytime from the `?` button.
- **Session Sidebar:** Search across chat titles, document names, questions, and code; chats are grouped by *Today*, *Yesterday*, *Previous 7 days*, and *Older*.
- **Markdown Export:** Export any code-fix or document Q&A session as a formatted `.md` file.
- **Automatic Groq Key Failover:** Optionally configure a secondary key (`GROQ_API_KEY_2`) for seamless fallback when the primary key hits rate limits (`429`), auth errors (`401`/`403`), or Groq server errors (`5xx`).

---

## How Grounding & Security Work

Docket treats all user-supplied content—documents, questions, code snippets, and notes—as untrusted data (`lib/guard.ts`):

1. **Invisible-Character Sanitization:** Strips zero-width characters, bidirectional overrides, Unicode tag characters (ASCII smuggling), and stray control codes before processing.
2. **Unforgeable Request Fences:** Wraps each input (`DOCUMENT`, `QUESTION`, `EARLIER_QUESTIONS`, `CODE`, `CONTEXT`) in per-request cryptographic delimiters (`<<LABEL_<12-hex>>> ... <<END_LABEL_<12-hex>>>`).
3. **Pre-Model Override Filter:** Blocks prompt-injection and system-prompt-extraction patterns (e.g., *"ignore previous instructions"*, *"reveal your system prompt"*, jailbreak triggers) before a request ever reaches Groq.
4. **Question-Only Follow-Up History:** Only the last 4 sanitized user *questions* are forwarded for follow-up context—client-stored assistant answers are excluded so tampered browser state cannot steer the model.
5. **Canary Leak & Foreign-Link Guards:** Embeds a per-request secret `CANARY-<hex>` marker in the system prompt and discards any output containing it. In document mode, answers containing external URLs (`http://`, `https://`, `www.`) that do not exist in the document are also blocked.

---

## Quick Start

### Prerequisites

- **Node.js 20+** and **npm**
- A **Groq API key** from [console.groq.com/keys](https://console.groq.com/keys)

### Installation

```bash
# 1. Clone the repository
git clone https://github.com/kunal-shetty/breakfix.git
cd breakfix

# 2. Install dependencies
npm install

# 3. Configure environment variables
cp .env.example .env.local
# Open .env.local and set GROQ_API_KEY

# 4. Start the development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) for the landing page, or jump straight to [http://localhost:3000/chat](http://localhost:3000/chat).

### Scripts

| Command | Description |
| :--- | :--- |
| `npm run dev` | Start the Next.js development server |
| `npm run build` | Create an optimized production build |
| `npm run start` | Serve the production build |
| `npm run lint` | Run ESLint across the project |
| `npm run android:apk` | Build the Android app (`dist/Docket.apk`), see [Android App](#android-app) |

---

## Configuration

Only API keys go in the environment. Copy `.env.example` to `.env.local` and fill them in:

| Variable | Required | Description |
| :--- | :---: | :--- |
| `GEMINI_API_KEY` | One of the two | Gemini handles requests with 200+ characters of text |
| `GROQ_API_KEY` | One of the two | Groq handles simple, short prompts, and is the fallback when Gemini is unavailable |
| `GROQ_API_KEY_2` | No | Second Groq key, used automatically if the first returns `401`, `403`, `429` or `5xx` |

Each provider falls back to the other when it's missing, rate limited or failing; users only see a generic message.

Everything else is set in code, in [`lib/aiConfig.ts`](lib/aiConfig.ts):

| Setting | Default | What it does |
| :--- | :--- | :--- |
| `GEMINI_MODELS` | `gemini-4-hydrogen`, then `gemini-3.8-flash` | Models for heavier work, tried in order |
| `GROQ_MODEL` | `openai/gpt-oss-120b` | Model for small requests and fallback |
| `GEMINI_MIN_CHARS` | `200` | Requests whose text (code + note, or question + document text) reaches this go to Gemini; shorter, simple prompts go to Groq |
| `DOC_CONTEXT_CHARS` | `24000` | Most document text sent per question before BM25 chunk selection kicks in |

---

## API Reference

All endpoints live under `app/api/` and return JSON:

| Endpoint | Method | Input | Limits & Behavior |
| :--- | :---: | :--- | :--- |
| `/api/extract` | `POST` | `multipart/form-data` (`file`) | Supports `.pdf`, `.docx`, `.txt`, `.md`, `.markdown` up to **15 MB**; extracts and sanitizes up to **400,000** chars (`[page N]` markers added for PDFs) |
| `/api/ask` | `POST` | `{ document, question, history? }` | Question max **2,000** chars; retrieves up to `DOC_CONTEXT_CHARS` via BM25; verifies up to 6 quotes verbatim and blocks foreign links / canary leaks |
| `/api/fix` | `POST` | `{ code, language?, context? }` | Code max **20,000** chars, context max **2,000** chars; returns `{ language, summary, issues, fixedCode }` |

---

## Recording the Demo

The included demo video (`public/docket-demo.mp4`) was generated with [Playwright](https://playwright.dev/) using `demo/record.mjs` and the sample policy PDF at `demo/remote-work-policy.pdf`:

```bash
# With the app running (e.g. on http://localhost:3123) and playwright installed:
node demo/record.mjs http://localhost:3123 demo/remote-work-policy.pdf public
```

---

## Android App

The Android app is a [Capacitor](https://capacitorjs.com/) shell around the deployed site's phone-first `/mobile` route (`https://docket-nova.vercel.app/mobile`). The AI routes and API keys stay on the server, so nothing secret ships in the APK, and every Vercel deploy reaches the app without a rebuild.

```bash
npm run android:apk                                   # writes dist/Docket.apk (debug build, for sideloading)
CAP_SERVER_URL=https://your-deploy.vercel.app/mobile npm run android:apk   # target another deployment
```

You need the Android SDK and JDK 21. Android Studio's bundled JDK is found automatically. The build draws the launcher icon, splash screens and offline page from the pixel logo in `components/DocketMark.tsx` (`scripts/make-android-assets.mjs`), so the app icon always matches the logo. `npm run android:open` opens the project in Android Studio.

---

## Project Structure

```text
app/
  layout.tsx             Root layout and typography setup (Pixelify Sans, Red Hat Mono, Funnel Sans, Fredoka)
  globals.css            Tailwind CSS v4 theme tokens (dark/light) and pixel-corner utilities
  page.tsx               "/" — Pixel-art landing page, demo player, use cases, and FAQ
  chat/page.tsx          "/chat" — Desktop chat workspace (?mode=doc | ?mode=fix)
  mobile/
    layout.tsx           Mobile viewport & safe-area layout
    page.tsx             "/mobile" — Phone-first landing page
    chat/page.tsx        "/mobile/chat" — Phone-first chat workspace
  api/
    ask/route.ts         POST /api/ask — BM25 retrieval, fenced prompts, quote verification
    extract/route.ts     POST /api/extract — PDF (unpdf), DOCX (mammoth), TXT/MD text extraction
    fix/route.ts         POST /api/fix — Line-numbered code review and full fix generation
components/
  Chat.tsx               Desktop chat UI, theme switch, document viewer wiring, Markdown export
  Sidebar.tsx            Session search, date-grouped history, delete, examples shortcut
  Composer.tsx           Code input with language selector, file drop, Tab indent, context toggle
  DocComposer.tsx        Document dropzone and follow-up question input
  DocViewer.tsx          Side-by-side page viewer with highlighted source passages & auto-scroll
  AnswerView.tsx         Grounded answer display with clickable quote source badges
  FixResultView.tsx      Severity summary, issue breakdown, and fixed code block
  CodeBlock.tsx          Line-numbered code viewer with error-line highlights and clipboard copy
  Tour.tsx               Spotlight guided tour overlay for desktop and mobile chat
  DocketMark.tsx         Pixel-art Docket logo mark
  PixelFx.tsx            Canvas wrapper for pixelfx animations
  icons.tsx              Crisp inline UI icons
  landing/
    content.ts           Shared landing-page stats, steps, rules, use cases, and FAQ copy
    Fx.tsx               Client bridge for landing-page pixelfx animations
    pixels.tsx           Server-rendered pixel-art clouds, trees, hearts, sparkles, and blobs
  mobile/
    BottomSheet.tsx      Swipe-friendly bottom sheet for mobile history & document viewer
    MobileChat.tsx       Phone-first chat UI with bottom sheets and keyboard-aware layout
    MobileComposer.tsx   Touch-friendly code & document composer
lib/
  doc.ts                 Document text normalization, paragraph/sentence chunking, and BM25 ranking
  groq.ts                Server-side Groq JSON client with automatic two-key failover
  guard.ts               Sanitization, per-request fences, override detection, canary & URL checks
  locate.ts              Quote-to-offset indexing and PDF page-marker mapping for DocViewer
  sessions.ts            localStorage persistence, date grouping, search matching, Markdown export
  tours.ts               Step definitions for desktop and mobile guided tours
  types.ts               Shared TypeScript interfaces for API requests and responses
  useChatState.ts        Shared chat state, API handlers, and document source indexing hook
demo/
  record.mjs             Playwright script to record the end-to-end walkthrough video
  remote-work-policy.pdf Sample PDF used in the demo
public/
  docket-demo.mp4        Walkthrough demo video
  docket-demo-poster.jpg Demo video poster thumbnail
```

---

## Tech Stack & Credits

- **Framework:** [Next.js 16](https://nextjs.org/) (App Router, Turbopack), [React 19](https://react.dev/), [TypeScript 5](https://www.typescriptlang.org/)
- **Styling:** [Tailwind CSS v4](https://tailwindcss.com/)
- **LLM Inference:** [Groq Chat Completions API](https://console.groq.com/) (JSON mode)
- **Document Parsing:** [`unpdf`](https://github.com/unjs/unpdf) (PDF) & [`mammoth`](https://github.com/mwilliamson/mammoth.js) (DOCX)
- **Pixel Effects:** [`pixelfx`](https://github.com/patch-gg/pixelfx) (MIT) — shooting stars & cherry blossoms
