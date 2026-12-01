// Pixel-art shapes for the landing page, rasterised from circles into crisp SVG squares.
// They render on the server: no images, no client JS.

type Circle = [cx: number, cy: number, r: number];

interface BlobProps {
  /** Grid size in cells. */
  w: number;
  h: number;
  circles: Circle[];
  /** Fill, plus a shade for cells along the bottom edge and a highlight along the top edge. */
  fill: string;
  shade?: string;
  light?: string;
  /** Extra filled rectangles [x, y, w, h], e.g. a flat cloud base or a tree trunk. */
  rects?: { x: number; y: number; w: number; h: number; fill: string }[];
  className?: string;
  /** How the grid scales into its box. "slice" crops instead of stretching, so cells stay square. */
  fit?: "meet" | "slice";
  style?: React.CSSProperties;
}

function rasterise(w: number, h: number, circles: Circle[]): boolean[] {
  const on = new Array<boolean>(w * h).fill(false);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++)
      on[y * w + x] = circles.some(([cx, cy, r]) => (x + 0.5 - cx) ** 2 + (y + 0.5 - cy) ** 2 <= r * r);
  return on;
}

/** One SVG path per colour, one unit square per cell, merged into horizontal runs to keep it small. */
function runs(w: number, h: number, pick: (x: number, y: number) => boolean): string {
  let d = "";
  for (let y = 0; y < h; y++) {
    let x = 0;
    while (x < w) {
      if (!pick(x, y)) {
        x++;
        continue;
      }
      const start = x;
      while (x < w && pick(x, y)) x++;
      d += `M${start} ${y}h${x - start}v1h${start - x}z`;
    }
  }
  return d;
}

export function PixelBlob({ w, h, circles, fill, shade, light, rects = [], className, fit = "meet", style }: BlobProps) {
  const on = rasterise(w, h, circles);
  const at = (x: number, y: number) => x >= 0 && y >= 0 && x < w && y < h && on[y * w + x];
  const isShade = (x: number, y: number) => !!shade && at(x, y) && (!at(x, y + 1) || !at(x, y + 2));
  const isLight = (x: number, y: number) => !!light && at(x, y) && !at(x, y - 1) && !isShade(x, y);
  const body = (x: number, y: number) => at(x, y) && !isShade(x, y) && !isLight(x, y);

  return (
    <svg
      viewBox={`0 0 ${w} ${h}`}
      preserveAspectRatio={fit === "slice" ? "xMidYMax slice" : "xMidYMid meet"}
      shapeRendering="crispEdges"
      aria-hidden
      className={className}
      style={style}
    >
      {rects.map((r, i) => (
        <rect key={i} x={r.x} y={r.y} width={r.w} height={r.h} fill={r.fill} />
      ))}
      <path d={runs(w, h, body)} fill={fill} />
      {shade && <path d={runs(w, h, isShade)} fill={shade} />}
      {light && <path d={runs(w, h, isLight)} fill={light} />}
    </svg>
  );
}

/** A small puffy cloud. */
export function PixelCloud({ className, fill = "#ffffff", shade = "#f1dcea" }: { className?: string; fill?: string; shade?: string }) {
  return (
    <PixelBlob
      w={36}
      h={16}
      circles={[[9, 10, 6], [17, 7, 7], [26, 9, 6], [31, 12, 4], [5, 13, 3.5]]}
      rects={[]}
      fill={fill}
      shade={shade}
      className={className}
    />
  );
}

/** A cherry tree: a pink canopy of overlapping puffs on a forked trunk. */
export function PixelTree({ className, flip = false }: { className?: string; flip?: boolean }) {
  return (
    <PixelBlob
      w={48}
      h={52}
      circles={[[14, 16, 10], [26, 11, 11], [37, 17, 9], [20, 25, 9], [33, 26, 9], [8, 25, 6], [42, 27, 5]]}
      rects={[
        { x: 22, y: 30, w: 5, h: 22, fill: "#7a4a35" },
        { x: 25, y: 30, w: 2, h: 22, fill: "#5e3626" },
        { x: 17, y: 30, w: 6, h: 3, fill: "#7a4a35" },
        { x: 26, y: 33, w: 7, h: 3, fill: "#7a4a35" },
      ]}
      fill="#f3a3c0"
      shade="#d97aa2"
      light="#ffd1e1"
      className={className}
      style={flip ? { transform: "scaleX(-1)" } : undefined}
    />
  );
}

/** A full-width cloud bank, used as the divider into the white section. Cells stay square; edges crop. */
export function CloudBank({ className, fill = "#ffffff", shade }: { className?: string; fill?: string; shade?: string }) {
  const W = 220, H = 30;
  // deterministic puffs along the width
  const circles: Circle[] = [];
  for (let i = 0, x = -4; x < W + 8; i++) {
    const r = 6 + ((i * 37) % 7);
    circles.push([x, H - 6 - ((i * 13) % 6), r]);
    x += r * 1.3;
  }
  return (
    <PixelBlob
      w={W}
      h={H}
      circles={circles}
      rects={[{ x: 0, y: H - 8, w: W, h: 8, fill }]}
      fill={fill}
      shade={shade}
      fit="slice"
      className={className}
    />
  );
}

/** A 7x6 pixel heart. */
export function PixelHeart({ className, fill = "#ffffff" }: { className?: string; fill?: string }) {
  const rows = [".##.##.", "#######", "#######", ".#####.", "..###..", "...#..."];
  const d = rows.map((r, y) => [...r].map((c, x) => (c === "#" ? `M${x} ${y}h1v1h-1z` : "")).join("")).join("");
  return (
    <svg viewBox="0 0 7 6" shapeRendering="crispEdges" aria-hidden className={className}>
      <path d={d} fill={fill} />
    </svg>
  );
}

/** A 5x5 four-point sparkle. */
export function PixelSparkle({ className, fill = "#ffffff" }: { className?: string; fill?: string }) {
  return (
    <svg viewBox="0 0 5 5" shapeRendering="crispEdges" aria-hidden className={className}>
      <path d="M2 0h1v5h-1zM0 2h5v1h-5z" fill={fill} />
    </svg>
  );
}
