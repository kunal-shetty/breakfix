"use client";

import * as runeCircle from "pixelfx/fx/arcane/rune-circle";
import * as sparkArc from "pixelfx/fx/lightning/spark-arc";
import * as cherryBlossoms from "pixelfx/fx/weather/cherry-blossoms";
import * as shootingStars from "pixelfx/fx/weather/shooting-stars";
import PixelFx from "../PixelFx";

// Effect modules can't cross from a server component into a client one, so they are picked by name here.
const EFFECTS = { runeCircle, sparkArc, cherryBlossoms, shootingStars };

type Props = Omit<React.ComponentProps<typeof PixelFx>, "effect"> & { name: keyof typeof EFFECTS };

export default function Fx({ name, ...rest }: Props) {
  return <PixelFx effect={EFFECTS[name]} {...rest} />;
}
