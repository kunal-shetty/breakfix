// Builds everything the Android app needs from Docket's pixel-art logo (components/DocketMark.tsx):
//   assets/*.png   source images that @capacitor/assets turns into launcher icons and splash screens
//   android-shell/ the small local pages bundled in the APK (loading + offline), with the same logo
// The pixel grid and colours are read from DocketMark.tsx, so the app icon always matches the logo.
//
// Usage: node scripts/make-android-assets.mjs   (CAP_SERVER_URL overrides the deployed site, as in capacitor.config.ts)
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const source = readFileSync(join(root, "components", "DocketMark.tsx"), "utf8");

const rowsBlock = source.match(/const ROWS = \[([\s\S]*?)\];/);
const colorsBlock = source.match(/const COLORS[^=]*= \{([\s\S]*?)\};/);
if (!rowsBlock || !colorsBlock) throw new Error("Could not find ROWS/COLORS in DocketMark.tsx");
const ROWS = [...rowsBlock[1].matchAll(/"([^"]+)"/g)].map((m) => m[1]);
const COLORS = Object.fromEntries([...colorsBlock[1].matchAll(/(\w+):\s*"(#[0-9a-fA-F]{3,8})"/g)].map((m) => [m[1], m[2]]));

// Brand colours from the landing page.
const BLUSH = "#fbeff3";
const NIGHT = "#15131d";

// Bounding box of the drawn cells, so the mark is optically centred.
let minX = Infinity, maxX = -1, minY = Infinity, maxY = -1;
ROWS.forEach((row, y) =>
  [...row].forEach((c, x) => {
    if (c === ".") return;
    minX = Math.min(minX, x); maxX = Math.max(maxX, x);
    minY = Math.min(minY, y); maxY = Math.max(maxY, y);
  }),
);
const cols = maxX - minX + 1;
const rows = maxY - minY + 1;

/** SVG of the mark at `cell` px per pixel, centred on a size×size canvas. */
function markSvg(size, cell, background) {
  const ox = Math.round((size - cols * cell) / 2) - minX * cell;
  const oy = Math.round((size - rows * cell) / 2) - minY * cell;
  let rects = "";
  ROWS.forEach((row, y) =>
    [...row].forEach((c, x) => {
      const fill = COLORS[c];
      if (!fill) return;
      const opacity = c === "s" ? ' fill-opacity="0.9"' : "";
      rects += `<rect x="${ox + x * cell}" y="${oy + y * cell}" width="${cell}" height="${cell}" fill="${fill}"${opacity}/>`;
    }),
  );
  const bg = background ? `<rect width="${size}" height="${size}" fill="${background}"/>` : "";
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" shape-rendering="crispEdges">${bg}${rects}</svg>`;
}

async function write(name, svg) {
  await sharp(Buffer.from(svg)).png().toFile(join(root, "assets", name));
  console.log(`assets/${name}`);
}

// The app opens the phone-first /mobile route of the deployed site.
const SERVER_URL = process.env.CAP_SERVER_URL || "https://docket-nova.vercel.app/mobile";

/** A local page shown inside the app: the logo, a message and a button that opens the site. */
function shellPage({ title, heading, body, button, autoOpen }) {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${title}</title>
<style>
  * { box-sizing: border-box; }
  html, body { height: 100%; margin: 0; }
  body { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 16px;
    padding: 24px; text-align: center; background: ${BLUSH}; color: #1d1530;
    font: 16px/1.5 system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; }
  img { width: 112px; height: auto; image-rendering: pixelated; }
  h1 { margin: 0; font-size: 22px; color: #5b3d8f; }
  p { margin: 0; max-width: 300px; color: #5a5070; }
  button { margin-top: 6px; padding: 12px 22px; border: 0; cursor: pointer; background: #c2306a; color: #fff;
    font: 600 15px/1 system-ui, sans-serif; box-shadow: 4px 4px 0 #2a1c45; }
  button:active { transform: translate(2px, 2px); box-shadow: 2px 2px 0 #2a1c45; }
</style>
</head>
<body>
<img src="docket-mark.png" alt="Docket" />
<h1>${heading}</h1>
<p>${body}</p>
<button type="button" onclick="openDocket()">${button}</button>
<script>
  function openDocket() { window.location.replace(${JSON.stringify(SERVER_URL)}); }
  window.addEventListener("online", openDocket);
  ${autoOpen ? "openDocket();" : ""}
</script>
</body>
</html>
`;
}

mkdirSync(join(root, "assets"), { recursive: true });
mkdirSync(join(root, "android-shell"), { recursive: true });
await sharp(Buffer.from(markSvg(192, 10, null))).png().toFile(join(root, "android-shell", "docket-mark.png"));
writeFileSync(
  join(root, "android-shell", "index.html"),
  shellPage({ title: "Docket", heading: "Opening Docket…", body: "Read it, quote it.", button: "Open Docket", autoOpen: true }),
);
writeFileSync(
  join(root, "android-shell", "offline.html"),
  shellPage({
    title: "Docket · offline",
    heading: "You're offline",
    body: "Docket needs an internet connection to read your documents and answer questions.",
    button: "Try again",
    autoOpen: false,
  }),
);
console.log("android-shell/index.html, android-shell/offline.html, android-shell/docket-mark.png");
// Legacy square icon: the mark at about 60% of the tile.
await write("icon-only.png", markSvg(1024, 36, BLUSH));
// Adaptive icon foreground: Android insets this layer by 16.7% per side; at 38px per pixel the
// mark stays inside the circular safe zone, so round launcher masks never clip it.
await write("icon-foreground.png", markSvg(1024, 38, null));
await write("icon-background.png", `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024"><rect width="1024" height="1024" fill="${BLUSH}"/></svg>`);
// Splash screens (light and dark).
await write("splash.png", markSvg(2732, 40, BLUSH));
await write("splash-dark.png", markSvg(2732, 40, NIGHT));
