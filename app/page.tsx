import Link from "next/link";
import DocketMark from "@/components/DocketMark";
import Fx from "@/components/landing/Fx";
import { CloudBank, PixelBlob, PixelCloud, PixelHeart, PixelSparkle, PixelTree } from "@/components/landing/pixels";

const PEACH = "#f4c3b8";
const PLUM = "#5b3d8f";
const INK = "#3d2766"; // text on peach: 7.9:1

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

export default function Landing() {
  return (
    <div className="overflow-x-hidden" style={{ background: PEACH }}>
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
            <a href="#modes" className="hover:text-white">two modes</a>
            <a href="#strict" className="hover:text-white">strict answers</a>
          </div>
          <Link
            href="/chat"
            className="px-corners chrome ml-auto bg-white px-4 py-2.5 text-[12px] text-[#5b3d8f] uppercase transition hover:bg-[#ffe4ee] md:ml-0"
          >
            open app
          </Link>
        </nav>

        {/* headline + floating page */}
        <div className="relative mx-auto mt-10 grid max-w-[1180px] items-center gap-10 px-6 md:mt-16 md:grid-cols-[1.1fr_1fr]">
          <div className="relative min-w-0">
            <PixelHeart className="absolute -top-8 left-[38%] w-6" />
            <PixelSparkle className="absolute top-10 -left-4 w-4 opacity-80" />
            <h1
              className="font-round text-[64px] leading-[0.95] font-bold tracking-tight drop-shadow-[0_4px_0_rgba(255,255,255,0.45)] sm:text-[92px] lg:text-[108px]"
              style={{ color: INK }}
            >
              Read it.
              <br />
              <span className="text-[#c2306a]">Quote it.</span>
            </h1>
            <p className="mt-6 max-w-[440px] text-[18px] leading-relaxed font-medium" style={{ color: INK }}>
              Hand Docket a file and ask away. Every answer comes <b>only</b> from your document, quoted back
              word for word. Broken code? It fixes that too.
            </p>
            <div className="mt-9 flex flex-wrap gap-4">
              <Btn href="/chat">start chatting</Btn>
              <Btn href="#how" variant="ghost">learn more</Btn>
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

        {/* falling petals over everything */}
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

      {/* ───────────── How it works ───────────── */}
      <section id="how" className="relative bg-white px-6 pt-6 pb-24">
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
                  <p className="mt-1 text-[15px] leading-relaxed text-[#74587a]">{s.body}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* ───────────── Two modes ───────────── */}
      <section id="modes" className="bg-white px-6 pb-28">
        <div className="mx-auto max-w-[1100px] text-center">
          <h2 className="font-display text-[44px] text-[#5b3d8f] sm:text-[56px]">Two modes</h2>
          <p className="mx-auto mt-2 max-w-[460px] text-[16px] font-medium text-[#c2306a]">
            One chat window. Switch between them from the top bar, and every chat is saved in your browser.
          </p>

          <div className="mt-12 grid gap-6 text-left md:grid-cols-2">
            {[
              {
                fx: "runeCircle" as const,
                tag: "ask a document",
                title: "Answers straight from your file",
                points: ["PDF, DOCX, TXT and Markdown", "Every answer backed by verified quotes", "Refuses anything the file doesn't say"],
                bg: "#2a1c45",
              },
              {
                fx: "sparkArc" as const,
                tag: "fix code",
                title: "Bugs found, explained and fixed",
                points: ["Python, JavaScript, Go, Rust and more", "Each issue: what, why and how it was fixed", "Buggy lines highlighted in your snippet"],
                bg: "#1d1630",
              },
            ].map((m) => (
              <article key={m.tag} className="px-corners bg-[#fbeff3] p-2">
                <div className="flex h-[220px] items-center justify-center overflow-hidden" style={{ background: m.bg }}>
                  <Fx name={m.fx} scale={2} />
                </div>
                <div className="p-6">
                  <span className="chrome bg-[#c2306a] px-2 py-1 text-[11px] text-white uppercase">{m.tag}</span>
                  <h3 className="mt-4 font-display text-[28px] leading-tight text-[#5b3d8f]">{m.title}</h3>
                  <ul className="mt-4 space-y-2 text-[15px] text-[#6f5a7a]">
                    {m.points.map((p) => (
                      <li key={p} className="flex items-start gap-3">
                        <PixelSparkle className="mt-1.5 w-3 shrink-0" fill="#c2306a" />
                        {p}
                      </li>
                    ))}
                  </ul>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* ───────────── Strict ───────────── */}
      <section id="strict" className="relative isolate overflow-hidden px-6 pt-36 pb-32" style={{ background: PLUM }}>
        <CloudBank className="absolute inset-x-0 top-0 h-[120px] w-full rotate-180" />
        <div className="pointer-events-none absolute inset-0 -z-10 opacity-70">
          <Fx name="shootingStars" fill />
        </div>
        <div className="mx-auto max-w-[1100px]">
          <h2 className="max-w-[640px] font-display text-[44px] leading-[1.05] text-white sm:text-[56px]">
            Strictly from your document. No exceptions.
          </h2>
          <div className="mt-12 grid gap-5 md:grid-cols-3">
            {RULES.map((r, i) => (
              <div key={r.title} className="px-corners bg-white/10 p-6 ring-1 ring-white/20 ring-inset backdrop-blur-sm">
                <span className="font-display text-[40px] leading-none text-[#ff9cc0]">0{i + 1}</span>
                <h3 className="mt-3 font-display text-[22px] text-white">{r.title}</h3>
                <p className="mt-2 text-[15px] leading-relaxed text-white/75">{r.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ───────────── CTA + footer ───────────── */}
      <section className="relative isolate overflow-hidden px-6 pt-24 pb-16 text-center" style={{ background: PEACH }}>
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
          <Btn href="/chat">start chatting</Btn>
        </div>
        <footer className="chrome mt-24 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-[12px]" style={{ color: INK }}>
          <span>Docket · llm on groq</span>
        </footer>
      </section>
    </div>
  );
}
