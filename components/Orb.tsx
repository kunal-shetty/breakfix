"use client";

import * as arcaneOrb from "pixelfx/fx/arcane/arcane-orb";
import * as xpOrb from "pixelfx/fx/pickups/xp-orb";
import PixelFx from "./PixelFx";

/** The assistant's mark: pixelfx's arcane orb. "hero" shows it whole; "avatar" crops to the orb. */
export default function Orb({ variant = "avatar", thinking = false }: { variant?: "hero" | "avatar"; thinking?: boolean }) {
  if (variant === "hero") return <PixelFx effect={arcaneOrb} scale={2} label="Glowing pixel-art orb" />;
  if (thinking) return <PixelFx effect={xpOrb} scale={1} crop={[16, 8, 40, 40]} speed={1.6} />;
  return <PixelFx effect={arcaneOrb} scale={1} crop={[46, 30, 44, 44]} />;
}
