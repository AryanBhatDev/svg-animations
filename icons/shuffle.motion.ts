import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// shuffle: the two crossing paths are drawn. Each arrow is one stroke,
// authored the way a hand draws it: from its origin on the left along the
// crossing curve to its end on the right, then its head last (from one barb
// through the tip to the other). Both arrows are drawn at once, so they cross
// in the middle together and their heads land together. It starts on the
// static frame: each arrow first runs back from its head into the pen (the
// stroke rewound, never wiped), then is drawn out again in one stroke,
// ending on the full arrows.
//
// Timing: the retract is short and gathers speed (an ease-in, 0.15 s); the
// draw gathers speed off the origin and slows into the head (an in-out,
// 0.6 s). Each cycle starts and ends full, so a loop repeats with no seam.
const RETRACT: CubicBezier = [0.55, 0, 1, 0.45];
const DRAW: CubicBezier = [0.5, 0, 0.35, 1];
const draw = { draw: true, retract: { duration: 0.15, ease: RETRACT }, duration: 0.6, ease: DRAW } as const;

const motion: IconMotionFile = {
  parts: {
    rising: { pivot: [12, 12] },
    falling: { pivot: [12, 12] },
  },
  steps: [
    [
      { part: "rising", ...draw },
      { part: "falling", ...draw },
    ],
  ],
  seamless: true,
  // A draw has no amplitude to scale.
  dials: { intensity: false, loop: true },
};

export default motion;
