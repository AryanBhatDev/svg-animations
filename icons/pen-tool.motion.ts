import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// pen-tool: a vector pen sets an anchor point. The whole pen (collar, nib,
// slit and breather hole, one part) is the actor; the page under its point is
// implied. The nib lifts a hair, dips down onto its point (an ease-in, the
// way a pen meets the page), rests there for a beat while the point is set,
// and lifts back to its place. Straight down, along the nib's own axis.
// A translate only, so no stroke changes weight.
//
// Told apart from pencil (scribbling side to side), type (a press that
// springs back) and mouse-pointer (a diagonal click): a vertical dip that
// lands, holds and lifts with no spring.
//
// Timing: an in-out lift, an ease-in dip that lands, a short hold, an in-out
// lift a touch past rest and an ease-out settle onto the static frame, so a
// loop sets another point with no seam.
const RAISE: CubicBezier = [0.45, 0, 0.55, 1];
const DIP: CubicBezier = [0.55, 0, 0.85, 0.4];
const HOLD: CubicBezier = [0, 0, 1, 1];
const LIFT: CubicBezier = [0.45, 0, 0.4, 1];
const SETTLE: CubicBezier = [0.3, 0.7, 0.3, 1];

const motion: IconMotionFile = {
  parts: {
    pen: { pivot: [12, 20.5] },
  },
  steps: [
    [
      {
        part: "pen",
        keyframes: { y: [0, -0.4, 1.25, 1.25, -0.1, 0] },
        times: [0, 0.2, 0.42, 0.55, 0.86, 1],
        ease: [RAISE, DIP, HOLD, LIFT, SETTLE],
        duration: 0.75,
      },
    ],
  ],
  // At 1.5 the point dips 1.9: its stroke stays about 0.9 inside the box's
  // bottom edge, and the collar rises 0.6 at most.
  intensity: { min: 0.5, max: 1.5 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
