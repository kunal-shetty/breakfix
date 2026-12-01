// Docket's mark: a pixel-art page with a folded corner and pink text lines. Static SVG, crisp at any whole scale.

const ROWS = [
  "..ooooooooo.....",
  "..owwwwwwwoo....",
  "..owwwwwwwofo...",
  "..owwwwwwwoffo..",
  "..owwwwwwwooooo.",
  "..owwwwwwwwwwwo.",
  "..owpppppwwwwwo.",
  "..owwwwwwwwwwwo.",
  "..owpppppppppwo.",
  "..owwwwwwwwwwwo.",
  "..owpppppppppwo.",
  "..owwwwwwwwwwwo.",
  "..owppppppwwwwo.",
  "..owwwwwwwwwwwo.",
  "..osssssssssssos",
  "..ooooooooooooos",
  "...ssssssssssss.",
];

const COLORS: Record<string, string> = {
  o: "#2a1c45",
  w: "#ffffff",
  s: "#e7d3e6",
  p: "#d9467a",
  f: "#eadff2",
};

const PATHS = Object.keys(COLORS).map((key) => {
  let d = "";
  ROWS.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      if (row[x] !== key) continue;
      let end = x;
      while (row[end + 1] === key) end++;
      d += `M${x} ${y}h${end - x + 1}v1h${x - end - 1}z`;
      x = end;
    }
  });
  return { key, d };
});

export default function DocketMark({ scale = 2, className, label }: { scale?: number; className?: string; label?: string }) {
  return (
    <svg
      viewBox={`0 0 16 ${ROWS.length}`}
      width={16 * scale}
      height={ROWS.length * scale}
      shapeRendering="crispEdges"
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className={className}
    >
      {PATHS.map((p) => (
        <path key={p.key} d={p.d} fill={p.key === "s" ? COLORS.s : COLORS[p.key]} opacity={p.key === "s" ? 0.9 : 1} />
      ))}
    </svg>
  );
}
