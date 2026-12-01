// Records a Docket demo: landing page → ask a document (answer + refusal) → light mode → fix code.
// Usage: node record.mjs <baseUrl> <pdfPath> <outDir>
import { chromium } from "playwright";
import path from "node:path";
import fs from "node:fs";

const [base = "http://localhost:3123", pdf, outDir = "."] = process.argv.slice(2);
const W = 1440, H = 900;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// A visible cursor + click ripple, since recorded video has no pointer.
const CURSOR = () => {
  const install = () => {
    if (document.getElementById("__demo_cursor")) return;
    const c = document.createElement("div");
    c.id = "__demo_cursor";
    c.style.cssText =
      "position:fixed;left:0;top:0;width:22px;height:22px;z-index:2147483647;pointer-events:none;" +
      "transform:translate(-100px,-100px);transition:transform 0s;";
    c.innerHTML =
      '<svg width="22" height="22" viewBox="0 0 22 22"><path d="M3 2l15 8-6.5 1.6L9 18z" fill="#fff" stroke="#1d1530" stroke-width="1.6" stroke-linejoin="round"/></svg>';
    document.documentElement.appendChild(c);
    addEventListener("mousemove", (e) => (c.style.transform = `translate(${e.clientX - 3}px,${e.clientY - 2}px)`), true);
    addEventListener(
      "mousedown",
      (e) => {
        const r = document.createElement("div");
        r.style.cssText =
          `position:fixed;left:${e.clientX - 18}px;top:${e.clientY - 18}px;width:36px;height:36px;border-radius:50%;` +
          "border:3px solid #c2306a;z-index:2147483646;pointer-events:none;transition:transform .45s ease-out,opacity .45s;";
        document.documentElement.appendChild(r);
        requestAnimationFrame(() => {
          r.style.transform = "scale(1.8)";
          r.style.opacity = "0";
        });
        setTimeout(() => r.remove(), 500);
      },
      true,
    );
  };
  if (document.readyState === "loading") addEventListener("DOMContentLoaded", install);
  else install();
};

const browser = await chromium.launch({ channel: "chrome" });
const context = await browser.newContext({
  viewport: { width: W, height: H },
  colorScheme: "dark",
  recordVideo: { dir: outDir, size: { width: W, height: H } },
});
await context.addInitScript(CURSOR);
const page = await context.newPage();
page.setDefaultTimeout(60_000);

let mouse = { x: W / 2, y: H / 2 };
async function moveTo(locator) {
  await locator.scrollIntoViewIfNeeded();
  const b = await locator.boundingBox();
  const x = b.x + b.width / 2, y = b.y + b.height / 2;
  await page.mouse.move(x, y, { steps: 28 });
  mouse = { x, y };
  await sleep(250);
}
async function click(locator) {
  await moveTo(locator);
  await page.mouse.down();
  await sleep(90);
  await page.mouse.up();
  await sleep(500);
}
async function smoothScroll(toY, ms = 2200) {
  await page.evaluate(
    ([toY, ms]) =>
      new Promise((done) => {
        const from = scrollY, t0 = performance.now();
        const step = (now) => {
          const k = Math.min(1, (now - t0) / ms), e = k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2;
          scrollTo(0, from + (toY - from) * e);
          if (k < 1) requestAnimationFrame(step);
          else done();
        };
        requestAnimationFrame(step);
      }),
    [toY, ms],
  );
}
async function type(locator, text) {
  await click(locator);
  await page.keyboard.type(text, { delay: 45 });
  await sleep(400);
}

// ── 1. Landing ─────────────────────────────────────────
await page.goto(base + "/", { waitUntil: "networkidle" });
await page.mouse.move(mouse.x, mouse.y);
await sleep(3200);
const docH = await page.evaluate(() => document.body.scrollHeight);
await smoothScroll(900, 2400);
await sleep(1800);
await smoothScroll(1750, 2200);
await sleep(2000);
await smoothScroll(2650, 2200);
await sleep(2000);
await smoothScroll(docH, 2000);
await sleep(1500);
await smoothScroll(0, 2200);
await sleep(800);
await click(page.getByRole("link", { name: /start chatting/i }).first());

// ── 2. Ask a document ──────────────────────────────────
await page.waitForURL("**/chat");
await page.waitForLoadState("networkidle");
await sleep(1500);
await click(page.getByRole("button", { name: /ask a document/i }));
await sleep(1200);
await moveTo(page.getByText("Drop a document here"));
await page.locator('input[type="file"]').setInputFiles(pdf);
await page.getByText("remote-work-policy.pdf").waitFor();
await sleep(1500);

const question = page.getByPlaceholder(/Ask something about/);
await type(question, "How many days a week can I work from home?");
await page.keyboard.press("Enter");
await page.getByText(/from the document · /).first().waitFor();
await sleep(4000);

await type(page.getByPlaceholder(/Ask something about/), "What's the capital of France?");
await page.keyboard.press("Enter");
await page.getByText(/couldn't find the answer/i).waitFor();
await sleep(3500);

// ── 3. Light mode ──────────────────────────────────────
await click(page.getByRole("button", { name: /switch to light mode/i }));
await sleep(3000);

// ── 4. Fix code ────────────────────────────────────────
await click(page.getByRole("button", { name: /fix code/i }).first());
await sleep(1500);
await click(page.getByRole("button", { name: /sneaky logic bug/i }));
await sleep(1500);
await click(page.getByTitle("Fix code (Ctrl + Enter)"));
await page.getByText(/complete fixed code/i).waitFor({ timeout: 90_000 });
await sleep(2500);
const scroller = page.locator("main .overflow-y-auto").first();
for (let i = 0; i < 6; i++) {
  await scroller.evaluate((el) => el.scrollBy({ top: 260, behavior: "smooth" }));
  await sleep(900);
}
await sleep(2500);

const video = page.video();
await context.close();
await browser.close();
const src = await video.path();
const dest = path.join(outDir, "docket-demo.webm");
fs.renameSync(src, dest);
console.log(dest);
