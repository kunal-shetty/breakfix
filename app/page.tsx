import Link from "next/link";
import DocketMark from "@/components/DocketMark";
import Fx from "@/components/landing/Fx";
import { CloudBank, PixelBlob, PixelCloud, PixelHeart, PixelSparkle, PixelTree } from "@/components/landing/pixels";

const PEACH = "#f4c3b8";
const PLUM = "#5b3d8f";
const NIGHT = "#22163a";
const INK = "#3d2766"; // text on peach: 7.9:1
const PINK = "#c2306a";
// Soft neon glow for the hero headline, after the reference's glowing lettering.
const GLOW = "0 0 2px rgba(255,255,255,0.9), 0 0 14px rgba(194,48,106,0.45), 0 0 34px rgba(91,61,143,0.35)";
const MAUVE = "#74587a"; // body text on white: 6.1:1

const STATS = [
  { value: "4", label: "file types", note: "PDF, DOCX, TXT, MD" },
  { value: "15 MB", label: "per document", note: "long files are searched" },
  { value: "0", label: "guesses", note: "no quote, no answer" },
  { value: "2", label: "modes", note: "ask docs · fix code" },
];

const STEPS = [
  { n: 1, title: "Drop in a document", body: "PDF, Word, Markdown or plain text, up to 15 MB." },
  { n: 2, title: "Ask what you need", body: "Follow-ups work. Long files are searched for the parts that matter." },
  { n: 3, title: "Get quoted answers", body: "Every answer cites the lines it came from, or says it isn't there." },
];

const RULES = [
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

const USES = [
  { title: "Students", body: "Ask your lecture notes and readings, and get the exact line to cite." },
  { title: "Teams & HR", body: "Handbooks and policies answered in seconds, with no paraphrasing drift." },
  { title: "Contracts", body: "Find the clause on renewals or notice periods and see its wording." },
  { title: "Research", body: "Pull methods and findings straight out of a paper without skimming." },
  { title: "Manuals & docs", body: "Setup steps and specs from the manual, not from the internet." },
  { title: "Developers", body: "Paste broken code and get every bug explained, plus a full fix." },
];

const FAQ = [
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
];

const FOOTER = [
  {
    title: "Product",
    links: [
      { label: "Open the app", href: "/chat" },
      { label: "Ask a document", href: "/chat?mode=doc" },
      { label: "Fix code", href: "/chat?mode=fix" },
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

function Btn({ href, children, variant = "solid" }: { href: string; children: React.ReactNode; variant?: "solid" | "ghost" }) {
  return (
    <Link
      href={href}
      className={`px-corners chrome inline-flex items-center gap-2 px-6 py-3.5 text-[13px] uppercase transition active:translate-y-[3px] ${
        variant === "solid"
          ? "bg-[#c2306a] text-white shadow-[0_3px_0_#7d1d44] hover:bg-[#d23d77] active:shadow-none"
          : "text-[#3d2766] ring-2 ring-[#3d2766] ring-inset hover:bg-[#3d2766]/10"
      }`}
    >
      {children}
    </Link>
  );
}

function Eyebrow({ children, light = false }: { children: React.ReactNode; light?: boolean }) {
  return (
    <p className={`chrome mb-3 text-[12px] uppercase ${light ? "text-[#ffb3cf]" : "text-[#c2306a]"}`}>{children}</p>
  );
}

export default function Landing() {
  return (
    <div id="top" className="overflow-x-hidden scroll-smooth" style={{ background: PEACH }}>
      {/* ───────────── Hero ───────────── */}
      <section className="relative isolate min-h-[max(820px,min(100svh,980px))] overflow-hidden pb-40">
        {/* plum night sky, top right, with live shooting stars */}
        <div className="absolute -top-24 -right-40 -z-10 h-[760px] w-[1100px] max-w-none sm:-right-24">
          <PixelBlob
            w={110}
            h={76}
            circles={[[70, 22, 34], [96, 30, 26], [44, 14, 22], [58, 48, 22], [84, 54, 20], [102, 60, 14], [30, 30, 12]]}
            fill={PLUM}
            shade="#4a3078"
            light="#6e51a6"
            className="h-full w-full"
          />
          <div className="absolute top-[8%] right-[10%] h-[52%] w-[62%] opacity-90 [mask-image:radial-gradient(closest-side,black_55%,transparent)]">
            <Fx name="shootingStars" fill />
          </div>
        </div>

        {/* nav */}
        <nav className="relative z-10 mx-auto flex max-w-[1180px] items-center gap-6 px-6 pt-6">
          <Link href="/" className="flex items-center gap-2">
            <DocketMark scale={2} />
            <span className="font-display text-[28px] leading-none" style={{ color: INK }}>
              Docket
            </span>
          </Link>
          <div className="chrome ml-auto hidden items-center gap-7 text-[12px] text-white/90 md:flex">
            <a href="#how" className="hover:text-white">how it works</a>
            <a href="#demo" className="hover:text-white">demo</a>
            <a href="#uses" className="hover:text-white">use cases</a>
            <a href="#faq" className="hover:text-white">faq</a>
          </div>
          <Link
            href="/chat"
            className="px-corners chrome ml-auto bg-white px-4 py-2.5 text-[12px] text-[#5b3d8f] uppercase transition hover:bg-[#ffe4ee] md:ml-0"
          >
            open app
          </Link>
        </nav>

        {/* headline + floating page */}
        <div className="relative mx-auto mt-10 grid max-w-[1180px] items-center gap-10 px-6 md:mt-16 md:grid-cols-[1.15fr_1fr]">
          <div className="relative min-w-0">
            <PixelHeart className="absolute -top-8 left-[44%] w-6" />
            <PixelSparkle className="absolute top-10 -left-4 w-4 opacity-80" />
            <h1
              className="font-wide text-[44px] leading-[1.12] font-extralight tracking-[0.04em] uppercase sm:text-[64px] lg:text-[74px]"
              style={{ color: INK, textShadow: GLOW }}
            >
              Read it.
              <br />
              <span style={{ color: PINK }}>Quote it.</span>
            </h1>
            <p className="mt-7 max-w-[460px] text-[17px] leading-relaxed font-medium" style={{ color: INK }}>
              Hand Docket any document and ask away. Every answer comes <b>only</b> from your file, quoted back word
              for word, and it jumps to the page it came from.
            </p>
            <div className="mt-9 flex flex-wrap gap-4">
              <Btn href="/chat">start chatting</Btn>
              <Btn href="#demo" variant="ghost">watch the demo</Btn>
            </div>
          </div>

          <div className="relative flex min-w-0 justify-center md:justify-end">
            {/* thought bubble */}
            <div className="absolute -top-6 right-2 z-10 w-[170px] sm:right-6 sm:w-[210px]">
              <PixelCloud className="w-full drop-shadow-[0_6px_0_rgba(74,48,120,0.25)]" />
              <span className="absolute inset-0 flex items-center justify-center pb-1 font-round text-[17px] font-semibold text-[#5b3d8f]">
                is it in the doc?
              </span>
              <span className="absolute -bottom-4 left-10 block h-4 w-4 bg-white" />
              <span className="absolute -bottom-8 left-6 block h-2.5 w-2.5 bg-white" />
            </div>
            <div className="relative mt-28 mb-10 drop-shadow-[0_18px_0_rgba(40,20,80,0.35)]">
              <DocketMark scale={10} className="absolute -top-6 -left-14 rotate-[-8deg] opacity-80 sm:hidden" />
              <DocketMark scale={14} className="absolute -top-8 -left-20 hidden rotate-[-8deg] opacity-80 sm:block" />
              <DocketMark scale={10} className="bob relative sm:hidden" label="A pixel-art document" />
              <DocketMark scale={14} className="bob relative hidden sm:block" label="A pixel-art document" />
            </div>
          </div>
        </div>

        {/* falling petals behind the content */}
        <div className="pointer-events-none absolute inset-x-0 top-16 -z-[5] flex justify-center">
          {[3, 7].map((seed) => (
            <Fx
              key={seed}
              name="cherryBlossoms"
              layer="front"
              scale={4}
              crop={[0, 40, 320, 140]}
              className="shrink-0"
              options={{ seed, palette: ["#7d1d44", "#c2306a", "#f58bb0", "#ffc2d6", "#ffe6ef", "#ffffff"] }}
            />
          ))}
        </div>

        {/* trees + cloud bank at the foot of the hero */}
        <PixelTree className="absolute bottom-10 -left-12 -z-[5] w-[180px] sm:w-[240px]" />
        <PixelTree className="absolute right-[-50px] bottom-8 -z-[5] w-[170px] sm:w-[260px]" flip />
        <CloudBank className="absolute inset-x-0 bottom-0 h-[150px] w-full" shade="#f6e6ef" />
      </section>

      {/* ───────────── Stats ───────────── */}
      <section className="bg-white px-6 pt-20 pb-16 sm:pt-28">
        <dl className="mx-auto grid max-w-[1000px] grid-cols-2 gap-3 md:grid-cols-4">
          {STATS.map((s) => (
            <div key={s.label} className="px-corners bg-[#fbeff3] px-5 py-6 text-center">
              <dt className="sr-only">{s.label}</dt>
              <dd>
                <span className="block font-display text-[40px] leading-none text-[#5b3d8f]">{s.value}</span>
                <span className="chrome mt-2 block text-[12px] text-[#c2306a] uppercase">{s.label}</span>
                <span className="mt-1 block text-[13px] text-[#74587a]">{s.note}</span>
              </dd>
            </div>
          ))}
        </dl>
      </section>

      {/* ───────────── How it works ───────────── */}
      <section id="how" className="relative scroll-mt-6 bg-white px-6 pt-6 pb-24">
        <div className="mx-auto max-w-[1000px]">
          <div className="flex flex-col items-center gap-6 sm:flex-row sm:items-start">
            <div className="flex h-[120px] w-[120px] shrink-0 items-center justify-center rounded-full bg-[#fbeff3] shadow-[0_0_0_8px_#f6e6ef]">
              <DocketMark scale={4} className="ml-2" />
            </div>
            <blockquote className="max-w-[460px] pt-4 text-center font-display text-[28px] leading-tight text-[#5b3d8f] sm:text-left">
              <span className="text-[#c2306a]">“</span>To get answers from your own files, it&apos;s as simple as:
            </blockquote>
          </div>

          <ol className="mt-14 grid gap-10 sm:grid-cols-3">
            {STEPS.map((s, i) => (
              <li key={s.n} className="flex items-start gap-4" style={{ marginTop: `${[24, 0, 48][i]}px` }}>
                <span className="px-corners flex h-12 w-12 shrink-0 items-center justify-center bg-[#f6e6ef] font-display text-[22px] text-[#c2306a]">
                  {s.n}
                </span>
                <div>
                  <h3 className="font-display text-[21px] text-[#5b3d8f]">{s.title}</h3>
                  <p className="mt-1 text-[15px] leading-relaxed" style={{ color: MAUVE }}>{s.body}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* ───────────── Demo ───────────── */}
      <section id="demo" className="scroll-mt-6 bg-[#fbeff3] px-6 py-24">
        <div className="mx-auto grid max-w-[1180px] items-center gap-10 lg:grid-cols-[1.4fr_1fr]">
          <div>
            <Eyebrow>see it in action</Eyebrow>
            <h2 className="font-display text-[40px] leading-tight text-[#5b3d8f] sm:text-[52px]">One upload, two questions.</h2>
            <p className="mt-3 max-w-[560px] text-[16px] leading-relaxed" style={{ color: MAUVE }}>
              A real recording: a remote-work policy goes in, one question gets a quoted answer, and one that the
              policy doesn&apos;t cover gets turned down. Then a quick bug fix in light mode.
            </p>
            <div className="px-corners mt-8 bg-[#2a1c45] p-2 shadow-[6px_6px_0_#c2306a]">
              <video
                src="/docket-demo.mp4"
                poster="/docket-demo-poster.jpg"
                autoPlay
                muted
                loop
                playsInline
                controls
                preload="auto"
                className="block aspect-[16/10] w-full bg-black"
              >
                Your browser can&apos;t play this video. <a href="/docket-demo.mp4">Download it instead.</a>
              </video>
            </div>
          </div>

          {/* a sample exchange, as it appears in the app */}
          <div className="px-corners bg-[#15131d] p-5 text-[14px] text-[#e4e4e7] shadow-[6px_6px_0_#5b3d8f]">
            <div className="chrome flex items-center gap-2 border-b border-[#333] pb-3 text-[12px]">
              <span className="h-2 w-2 bg-[#b18cff]" />
              remote-work-policy.pdf
            </div>
            <p className="mt-4 ml-auto w-fit max-w-[85%] border border-[#333] bg-[#211d2b] px-3 py-2">
              How many days a week can I work from home?
            </p>
            <div className="mt-4 flex gap-3">
              <DocketMark scale={1} className="mt-1 shrink-0" />
              <div>
                <p>You can work from home up to three days per week.</p>
                <p className="mt-3 border-l-2 border-[#b18cff] bg-[#0d0d0f] px-3 py-2 text-[13px] text-[#a1a1aa]">
                  “Employees may work remotely up to three days per week.”
                </p>
              </div>
            </div>
            <p className="mt-5 ml-auto w-fit max-w-[85%] border border-[#333] bg-[#211d2b] px-3 py-2">
              What&apos;s the capital of France?
            </p>
            <div className="mt-4 flex gap-3">
              <DocketMark scale={1} className="mt-1 shrink-0" />
              <p className="border border-dashed border-[#444] px-3 py-2 text-[#a1a1aa]">
                I couldn&apos;t find the answer to that in the document.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ───────────── Use cases ───────────── */}
      <section id="uses" className="scroll-mt-6 bg-white px-6 py-24">
        <div className="mx-auto max-w-[1100px]">
          <div className="text-center">
            <Eyebrow>use cases</Eyebrow>
            <h2 className="font-display text-[40px] leading-tight text-[#5b3d8f] sm:text-[52px]">Made for documents you need to trust</h2>
          </div>
          <ul className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {USES.map((u, i) => (
              <li key={u.title} className="px-corners group bg-[#fbeff3] p-6 transition hover:-translate-y-1 hover:bg-[#f8e3ec]">
                <span className="chrome text-[12px] text-[#c2306a]">{String(i + 1).padStart(2, "0")}</span>
                <h3 className="mt-2 font-display text-[24px] text-[#5b3d8f]">{u.title}</h3>
                <p className="mt-1 text-[15px] leading-relaxed" style={{ color: MAUVE }}>{u.body}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ───────────── Strict ───────────── */}
      <section id="strict" className="relative isolate scroll-mt-6 overflow-hidden px-6 pt-36 pb-32" style={{ background: PLUM }}>
        <CloudBank className="absolute inset-x-0 top-0 h-[120px] w-full rotate-180" />
        <div className="pointer-events-none absolute inset-0 -z-10 opacity-70">
          <Fx name="shootingStars" fill />
        </div>
        <div className="mx-auto max-w-[1100px]">
          <Eyebrow light>how it stays honest</Eyebrow>
          <h2 className="max-w-[640px] font-display text-[44px] leading-[1.05] text-white sm:text-[56px]">
            Strictly from your document. No exceptions.
          </h2>
          <div className="mt-12 grid gap-5 md:grid-cols-3">
            {RULES.map((r, i) => (
              <div key={r.title} className="px-corners bg-white/10 p-6 ring-1 ring-white/20 ring-inset backdrop-blur-sm">
                <span className="font-display text-[40px] leading-none text-[#ff9cc0]">0{i + 1}</span>
                <h3 className="mt-3 font-display text-[22px] text-white">{r.title}</h3>
                <p className="mt-2 text-[15px] leading-relaxed text-white/80">{r.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ───────────── FAQ ───────────── */}
      <section id="faq" className="scroll-mt-6 bg-white px-6 py-24">
        <div className="mx-auto max-w-[820px]">
          <div className="text-center">
            <Eyebrow>faq</Eyebrow>
            <h2 className="font-display text-[40px] leading-tight text-[#5b3d8f] sm:text-[52px]">Questions, answered</h2>
          </div>
          <div className="mt-10 space-y-3">
            {FAQ.map((f) => (
              <details key={f.q} className="px-corners group bg-[#fbeff3] open:bg-[#f8e3ec]">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-6 py-5 text-[17px] font-semibold text-[#3d2766] [&::-webkit-details-marker]:hidden">
                  {f.q}
                  <span aria-hidden className="font-display text-[26px] leading-none text-[#c2306a] transition group-open:rotate-45">
                    +
                  </span>
                </summary>
                <p className="px-6 pb-6 text-[15px] leading-relaxed" style={{ color: MAUVE }}>{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* ───────────── CTA ───────────── */}
      <section className="relative isolate overflow-hidden px-6 pt-24 pb-44 text-center" style={{ background: PEACH }}>
        <PixelCloud className="absolute top-10 left-[6%] w-[160px] opacity-90" />
        <PixelCloud className="absolute top-24 right-[8%] w-[120px] opacity-80" />
        <PixelHeart className="mx-auto mb-6 w-8" fill="#c2306a" />
        <h2 className="font-display text-[48px] leading-tight sm:text-[64px]" style={{ color: INK }}>
          Got a document?
        </h2>
        <p className="mx-auto mt-3 max-w-[420px] text-[17px] font-medium" style={{ color: INK }}>
          Drop it in and start asking. Nothing to install, no account.
        </p>
        <div className="mt-9 flex justify-center">
          <Btn href="/chat?mode=doc">ask a document</Btn>
        </div>
        <PixelTree className="absolute bottom-0 -left-10 w-[160px] sm:w-[200px]" />
        <PixelTree className="absolute right-[-40px] bottom-0 w-[150px] sm:w-[190px]" flip />
      </section>

      {/* ───────────── Footer ───────────── */}
      <footer className="relative text-[#d9cfe8]" style={{ background: NIGHT }}>
        <CloudBank className="absolute inset-x-0 -top-[70px] h-[72px] w-full" fill={NIGHT} />
        <div className="mx-auto grid max-w-[1180px] gap-12 px-6 pt-14 pb-12 md:grid-cols-[1.4fr_repeat(3,1fr)]">
          <div>
            <Link href="/" className="flex items-center gap-2">
              <DocketMark scale={2} />
              <span className="font-display text-[28px] leading-none text-white">Docket</span>
            </Link>
            <p className="mt-4 max-w-[300px] text-[15px] leading-relaxed">
              Answers from your documents, quoted word for word. And a code fixer for the days you need one.
            </p>
            <Link
              href="/chat"
              className="px-corners chrome mt-6 inline-block bg-[#c2306a] px-4 py-2.5 text-[12px] text-white uppercase hover:bg-[#d23d77]"
            >
              open app
            </Link>
          </div>
          {FOOTER.map((col) => (
            <nav key={col.title} aria-label={col.title}>
              <h3 className="chrome text-[12px] text-[#ffb3cf] uppercase">{col.title}</h3>
              <ul className="mt-4 space-y-3 text-[15px]">
                {col.links.map((l) => (
                  <li key={l.label}>
                    {l.href.startsWith("http") ? (
                      <a href={l.href} target="_blank" rel="noreferrer" className="hover:text-white hover:underline">
                        {l.label}
                      </a>
                    ) : (
                      <Link href={l.href} className="hover:text-white hover:underline">
                        {l.label}
                      </Link>
                    )}
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
        <div className="border-t border-white/10">
          <div className="chrome mx-auto flex max-w-[1180px] flex-wrap items-center justify-between gap-3 px-6 py-5 text-[12px] text-[#b8acd0]">
            <span>© 2026 Docket</span>
            <span>answers powered by groq · made with pixels</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
