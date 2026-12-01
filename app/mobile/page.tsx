import Link from "next/link";
import DocketMark from "@/components/DocketMark";
import { FAQ, RULES, STATS, STEPS, USES } from "@/components/landing/content";
import Fx from "@/components/landing/Fx";
import { CloudBank, PixelBlob, PixelTree } from "@/components/landing/pixels";

// Phone-first landing page: one column, 16px+ text, 48px tap targets, swipeable use cases, and a
// "Start chatting" bar pinned above the home indicator. Copy is shared with the desktop page.

const PEACH = "#f4c3b8";
const PLUM = "#5b3d8f";
const NIGHT = "#22163a";
const INK = "#3d2766"; // on peach: 7.9:1
const MAUVE = "#74587a"; // on white: 6.1:1
const PINK = "#c2306a";

function SectionTitle({ eyebrow, children, light = false }: { eyebrow: string; children: React.ReactNode; light?: boolean }) {
  return (
    <>
      <p className={`chrome mb-2 text-[12px] uppercase ${light ? "text-[#ffb3cf]" : "text-[#c2306a]"}`}>{eyebrow}</p>
      <h2 className={`font-display text-[34px] leading-tight ${light ? "text-white" : "text-[#5b3d8f]"}`}>{children}</h2>
    </>
  );
}

export default function MobileLanding() {
  return (
    <div id="top" className="min-h-dvh overflow-x-hidden pb-[calc(84px+env(safe-area-inset-bottom))]" style={{ background: PEACH }}>
      {/* ── Top bar ── */}
      <header className="sticky top-0 z-20 border-b border-[#3d2766]/10 pt-[env(safe-area-inset-top)] backdrop-blur" style={{ background: "rgba(244,195,184,0.92)" }}>
        <div className="flex h-14 items-center justify-between px-4">
          <Link href="/mobile" className="flex min-h-11 items-center gap-2" aria-label="Docket home">
            <DocketMark scale={2} />
            <span className="font-display text-[24px] leading-none" style={{ color: INK }}>
              Docket
            </span>
          </Link>
          <Link
            href="/mobile/chat"
            className="chrome flex h-11 items-center bg-white px-4 text-[13px] uppercase active:bg-[#ffe4ee]"
            style={{ color: PLUM }}
          >
            Open app
          </Link>
        </div>
      </header>

      {/* ── Hero ── */}
      <section className="relative isolate overflow-hidden px-5 pt-8 pb-32">
        <div className="absolute -right-24 top-[42%] -z-10 aspect-[110/76] w-[150vw] max-w-[640px]">
          <PixelBlob
            w={110}
            h={76}
            circles={[[70, 22, 34], [96, 30, 26], [44, 14, 22], [58, 48, 22], [84, 54, 20], [102, 60, 14], [30, 30, 12]]}
            fill={PLUM}
            shade="#4a3078"
            light="#6e51a6"
            className="h-full w-full"
          />
        </div>

        <h1 className="text-[48px] leading-[0.98] font-extrabold tracking-[-0.03em]" style={{ color: INK }}>
          Read it.
          <br />
          <span style={{ color: PINK }}>Quote it.</span>
        </h1>
        <p className="mt-4 text-[17px] leading-relaxed font-medium" style={{ color: INK }}>
          Hand Docket any document and ask away. Every answer comes <b>only</b> from your file, quoted back word for word.
          Broken code? It fixes that too.
        </p>
        <div className="mt-6 grid gap-3">
          <Link
            href="/mobile/chat?mode=doc"
            className="px-corners chrome flex h-12 items-center justify-center bg-[#c2306a] text-[14px] text-white uppercase shadow-[0_3px_0_#7d1d44] active:translate-y-[3px] active:shadow-none"
          >
            Ask a document
          </Link>
          <Link
            href="/mobile/chat?mode=fix"
            className="px-corners chrome flex h-12 items-center justify-center text-[14px] uppercase ring-2 ring-[#3d2766] ring-inset active:bg-[#3d2766]/10"
            style={{ color: INK }}
          >
            Fix broken code
          </Link>
        </div>

        <div className="relative mt-12 flex justify-center">
          <DocketMark scale={8} className="absolute top-2 left-[calc(50%-96px)] rotate-[-8deg] opacity-80" />
          <DocketMark scale={8} className="bob relative" label="A pixel-art document" />
        </div>

        <PixelTree className="absolute bottom-6 -left-10 -z-[5] w-[150px]" />
        <PixelTree className="absolute right-[-40px] bottom-4 -z-[5] w-[140px]" flip />
        <CloudBank className="absolute inset-x-0 bottom-0 h-[90px] w-full" shade="#f6e6ef" />
      </section>

      {/* ── Stats ── */}
      <section className="bg-white px-5 pt-10 pb-8">
        <dl className="grid grid-cols-2 gap-3">
          {STATS.map((s) => (
            <div key={s.label} className="px-corners bg-[#fbeff3] px-3 py-5 text-center">
              <dt className="sr-only">{s.label}</dt>
              <dd>
                <span className="block font-display text-[34px] leading-none text-[#5b3d8f]">{s.value}</span>
                <span className="chrome mt-2 block text-[12px] text-[#c2306a] uppercase">{s.label}</span>
                <span className="mt-1 block text-[14px]" style={{ color: MAUVE }}>{s.note}</span>
              </dd>
            </div>
          ))}
        </dl>
      </section>

      {/* ── How it works ── */}
      <section id="how" className="bg-white px-5 py-10">
        <SectionTitle eyebrow="how it works">Three steps</SectionTitle>
        <ol className="mt-6 space-y-5">
          {STEPS.map((s) => (
            <li key={s.n} className="flex gap-4">
              <span className="px-corners flex h-12 w-12 shrink-0 items-center justify-center bg-[#f6e6ef] font-display text-[22px] text-[#c2306a]">
                {s.n}
              </span>
              <div>
                <h3 className="text-[18px] font-bold text-[#5b3d8f]">{s.title}</h3>
                <p className="mt-0.5 text-[16px] leading-relaxed" style={{ color: MAUVE }}>{s.body}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      {/* ── Demo ── */}
      <section id="demo" className="bg-[#fbeff3] px-5 py-10">
        <SectionTitle eyebrow="see it in action">One upload, two questions</SectionTitle>
        <div className="px-corners mt-6 bg-[#2a1c45] p-1.5 shadow-[5px_5px_0_#c2306a]">
          <video
            src="/docket-demo.mp4"
            poster="/docket-demo-poster.jpg"
            autoPlay
            muted
            loop
            playsInline
            controls
            preload="metadata"
            className="block aspect-[16/10] w-full bg-black"
          >
            <a href="/docket-demo.mp4">Download the demo video.</a>
          </video>
        </div>
        <p className="mt-4 text-[16px] leading-relaxed" style={{ color: MAUVE }}>
          A real recording: one question answered with a quote, one turned down because the document doesn&apos;t say.
        </p>
      </section>

      {/* ── Use cases: swipe sideways ── */}
      <section id="uses" className="bg-white py-10">
        <div className="px-5">
          <SectionTitle eyebrow="use cases">Made for documents you need to trust</SectionTitle>
          <p className="chrome mt-2 text-[12px] text-[#74587a]">swipe to see more →</p>
        </div>
        <ul className="mt-5 flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-px-5 px-5 pb-2 [scrollbar-width:none]">
          {USES.map((u, i) => (
            <li key={u.title} className="px-corners w-[78%] shrink-0 snap-start bg-[#fbeff3] p-5">
              <span className="chrome text-[12px] text-[#c2306a]">{String(i + 1).padStart(2, "0")}</span>
              <h3 className="mt-2 font-display text-[24px] text-[#5b3d8f]">{u.title}</h3>
              <p className="mt-1 text-[16px] leading-relaxed" style={{ color: MAUVE }}>{u.body}</p>
            </li>
          ))}
        </ul>
      </section>

      {/* ── Strict ── */}
      <section id="strict" className="relative isolate overflow-hidden px-5 pt-24 pb-12" style={{ background: PLUM }}>
        <CloudBank className="absolute inset-x-0 top-0 h-[70px] w-full rotate-180" />
        <div className="pointer-events-none absolute inset-0 -z-10 opacity-60">
          <Fx name="shootingStars" fill />
        </div>
        <SectionTitle eyebrow="how it stays honest" light>Strictly from your document</SectionTitle>
        <div className="mt-6 space-y-3">
          {RULES.map((r, i) => (
            <div key={r.title} className="px-corners bg-white/10 p-5 ring-1 ring-white/20 ring-inset">
              <span className="font-display text-[30px] leading-none text-[#ff9cc0]">0{i + 1}</span>
              <h3 className="mt-2 text-[18px] font-bold text-white">{r.title}</h3>
              <p className="mt-1 text-[16px] leading-relaxed text-white/80">{r.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ── FAQ ── */}
      <section id="faq" className="bg-white px-5 py-10">
        <SectionTitle eyebrow="faq">Questions, answered</SectionTitle>
        <div className="mt-6 space-y-2.5">
          {FAQ.map((f) => (
            <details key={f.q} className="px-corners group bg-[#fbeff3] open:bg-[#f8e3ec]">
              <summary className="flex min-h-[56px] cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 text-[16px] font-semibold text-[#3d2766] [&::-webkit-details-marker]:hidden">
                {f.q}
                <span aria-hidden className="font-display text-[26px] leading-none text-[#c2306a] transition group-open:rotate-45 motion-reduce:transition-none">
                  +
                </span>
              </summary>
              <p className="px-4 pb-4 text-[16px] leading-relaxed" style={{ color: MAUVE }}>{f.a}</p>
            </details>
          ))}
        </div>
      </section>

      {/* ── Footer ── */}
      <footer className="px-5 pt-10 pb-8 text-[#d9cfe8]" style={{ background: NIGHT }}>
        <div className="flex items-center gap-2">
          <DocketMark scale={2} />
          <span className="font-display text-[24px] leading-none text-white">Docket</span>
        </div>
        <p className="mt-3 text-[16px] leading-relaxed">Answers from your documents, quoted word for word.</p>
        <nav aria-label="Footer" className="mt-6 grid grid-cols-2 gap-x-4">
          {[
            { label: "Ask a document", href: "/mobile/chat?mode=doc" },
            { label: "Fix code", href: "/mobile/chat?mode=fix" },
            { label: "How it works", href: "#how" },
            { label: "Demo", href: "#demo" },
            { label: "FAQ", href: "#faq" },
            { label: "Back to top", href: "#top" },
            { label: "GitHub", href: "https://github.com/kunal-shetty/breakfix" },
            { label: "Desktop site", href: "/?view=desktop" },
          ].map((l) => (
            <a key={l.label} href={l.href} className="flex min-h-11 items-center text-[16px] active:text-white">
              {l.label}
            </a>
          ))}
        </nav>
        <p className="chrome mt-6 border-t border-white/10 pt-4 text-[12px] text-[#b8acd0]">© 2026 Docket · answers powered by groq</p>
      </footer>

      {/* ── Pinned call to action, above the home indicator ── */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-[#3d2766]/10 px-4 pt-3 pb-[max(12px,env(safe-area-inset-bottom))]" style={{ background: "rgba(244,195,184,0.95)" }}>
        <Link
          href="/mobile/chat"
          className="px-corners chrome flex h-12 items-center justify-center bg-[#c2306a] text-[14px] text-white uppercase shadow-[0_3px_0_#7d1d44] active:translate-y-[3px] active:shadow-none"
        >
          Start chatting
        </Link>
      </div>
    </div>
  );
}
