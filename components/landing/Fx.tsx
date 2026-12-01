"use client";

import * as cherryBlossoms from "pixelfx/fx/weather/cherry-blossoms";
import * as shootingStars from "pixelfx/fx/weather/shooting-stars";
import PixelFx from "../PixelFx";

// Effect modules can't cross from a server component into a client one, so they are picked by name here.
const EFFECTS = { cherryBlossoms, shootingStars };

type Props = Omit<React.ComponentProps<typeof PixelFx>, "effect"> & { name: keyof typeof EFFECTS };

export default function Fx({ name, ...rest }: Props) {
  return <PixelFx effect={EFFECTS[name]} {...rest} />;
}
