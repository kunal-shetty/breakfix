"use client";

import { useEffect, useRef } from "react";
import { clearFrame, composite, createFrame, createFx, type FxModule } from "pixelfx";

interface Props {
  /** An effect module, e.g. `import * as orb from "pixelfx/fx/arcane/arcane-orb"`. */
  effect: FxModule;
  /** Whole-number upscale, so every effect pixel stays a crisp square. */
  scale?: number;
  /** Part of the effect's frame to show: [x, y, w, h] in effect pixels. Defaults to the whole frame. */
  crop?: [number, number, number, number];
  /** Effect options: palette, seed, light… */
  options?: Record<string, unknown>;
  /** Playback speed multiplier. */
  speed?: number;
  /** Draw only the layer behind ("back") or in front of ("front") a character; both by default. */
  layer?: "back" | "front";
  /** Stretch to cover the parent box (keeps pixels square-ish via nearest-neighbour scaling). */
  fill?: boolean;
  className?: string;
  label?: string;
}

/** Plays a pixelfx effect on a canvas. Pauses off-screen; shows one still frame for reduced motion. */
export default function PixelFx({ effect, scale = 2, crop, options, speed = 1, layer, fill, className, label }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [fw, fh] = effect.meta.size;
  const [cx, cy, cw, ch] = crop ?? [0, 0, fw, fh];
  const optionsKey = JSON.stringify(options ?? {});

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    const [ox, oy] = effect.meta.origin;
    const frame = createFrame(fw, fh);
    const img = new ImageData(fw, fh);
    let fx = createFx(effect, { ...JSON.parse(optionsKey), x: ox, y: oy });

    const paint = () => {
      clearFrame(frame);
      fx.draw(frame, layer);
      composite(frame, img.data, null);
      ctx.clearRect(0, 0, cw, ch);
      ctx.putImageData(img, -cx, -cy, cx, cy, cw, ch);
    };

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      fx.update(effect.meta.duration * 0.4);
      paint();
      return;
    }

    let raf = 0;
    let last = 0;
    let visible = true;
    const tick = (now: number) => {
      const dt = last ? Math.min((now - last) / 1000, 0.1) : 0;
      last = now;
      fx.update(dt * speed);
      // one-shot effects restart when they finish, so they read as idle loops
      if (fx.done()) fx = createFx(effect, { ...JSON.parse(optionsKey), x: ox, y: oy });
      paint();
      raf = requestAnimationFrame(tick);
    };
    const io = new IntersectionObserver(([entry]) => {
      const now = entry.isIntersecting;
      if (now && !visible) {
        last = 0;
        raf = requestAnimationFrame(tick);
      } else if (!now && visible) {
        cancelAnimationFrame(raf);
      }
      visible = now;
    });
    io.observe(canvas);
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
    };
  }, [effect, fw, fh, cx, cy, cw, ch, optionsKey, speed, layer]);

  return (
    <canvas
      ref={ref}
      width={cw}
      height={ch}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className={`pixel ${className ?? ""}`}
      style={fill ? { width: "100%", height: "100%", objectFit: "cover" } : { width: cw * scale, height: ch * scale }}
    />
  );
}
