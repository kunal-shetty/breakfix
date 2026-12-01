// Minimal types for the parts of pixelfx (https://github.com/patch-gg/pixelfx) this app uses.

declare module "pixelfx" {
  export interface PixelFrame {
    w: number;
    h: number;
    ox: number;
    oy: number;
    color: Uint32Array;
    light: Uint32Array;
  }
  export interface FxMeta {
    name: string;
    size: [number, number];
    origin: [number, number];
    duration: number;
    loop?: boolean;
    fps?: number;
    options?: Record<string, unknown>;
  }
  export interface FxModule {
    meta: FxMeta;
  }
  export interface FxInstance {
    meta: FxMeta;
    readonly t: number;
    update(dt: number): void;
    draw(frame: PixelFrame, layer?: "back" | "front"): void;
    stop(): void;
    done(): boolean;
  }
  export function createFrame(w: number, h: number, ox?: number, oy?: number): PixelFrame;
  export function clearFrame(f: PixelFrame): PixelFrame;
  export function createFx(mod: FxModule, o?: Record<string, unknown>): FxInstance;
  export function composite(
    f: PixelFrame,
    out: Uint8ClampedArray,
    bg?: number | Uint32Array | null,
    lightK?: number,
  ): Uint8ClampedArray;
}

declare module "pixelfx/fx/*" {
  import type { FxMeta } from "pixelfx";
  export const meta: FxMeta;
}
