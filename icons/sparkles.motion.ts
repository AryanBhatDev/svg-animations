import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// sparkles: they twinkle. Each of the three glints (the big four-pointed
// sparkle, the small plus and the dot) is an actor of its own; there is no
// stage. All three go out at once, shrinking to a speck about their own
// centres, then light up again in turn, big to small: each grows from the
// speck a little past its size with a twist (the glint catching the light)
// and settles. The last one in lands on the static frame.
//
// Growing from a speck scales the strokes with the shapes: a glint starts as
// a point of light. Intensity can't push a shape smaller than a speck, so
// there is no intensity dial.
//
// Timing: a quick ease-in out (the light goes off), each glint held as a
// speck until its turn, an ease-out growth past its size (quick, then
// slowing, so the growth reads) and an in-out settle; the turns are
// staggered so they glint one after another.
const OUT: CubicBezier = [0.55, 0, 1, 0.45];
const BURST: CubicBezier = [0.3, 0.75, 0.4, 1];
const SETTLE: CubicBezier = [0.45, 0, 0.3, 1];
const HOLD: CubicBezier = [0, 0, 1, 1];

const motion: IconMotionFile = {
  parts: {
    sparkle: { pivot: [10.5, 13.5] },
    plus: { pivot: [18.5, 5.5] },
    dot: { pivot: [19.5, 11] },
  },
  steps: [
    [
      {
        part: "sparkle",
        keyframes: { scale: [1, 0.1, 1.12, 1, 1], rotate: [0, -30, 4, 0, 0] },
        times: [0, 0.12, 0.46, 0.64, 1],
        ease: [OUT, BURST, SETTLE, HOLD],
        duration: 0.9,
      },
      {
        part: "plus",
        keyframes: { scale: [1, 0.1, 0.1, 1.2, 1, 1], rotate: [0, -30, -30, 4, 0, 0] },
        times: [0, 0.12, 0.3, 0.62, 0.8, 1],
        ease: [OUT, HOLD, BURST, SETTLE, HOLD],
        duration: 0.9,
      },
      {
        part: "dot",
        keyframes: { scale: [1, 0.1, 0.1, 1.35, 1] },
        times: [0, 0.12, 0.48, 0.8, 1],
        ease: [OUT, HOLD, BURST, SETTLE],
        duration: 0.9,
      },
    ],
  ],
  seamless: true,
  dials: { intensity: false, loop: true },
};

export default motion;
