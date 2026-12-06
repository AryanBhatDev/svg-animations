import type { CubicBezier } from "@/lib/engine";
import { SWING_EASE } from "@/lib/engine/runtime-constants.generated";
import type { IconMotionFile } from "@/lib/icons/source";

// file-code: the code opens. The two brackets are the actors; the page is the
// stage and holds still. The brackets spread apart, each a unit outwards
// along the line, the way a block of code opens, then close back in, a hair
// past rest, and settle.
//
// Timing: the spread is an impulse (fast, slowing as it opens); the close is
// a sine in-out with a small overshoot and the last leg eases onto the static
// frame, so a loop repeats with no seam. Both brackets share the keys.
const OPEN: CubicBezier = [0.2, 0.85, 0.3, 1];

const spread = (dir: 1 | -1) => ({
  keyframes: { x: [0, dir, -0.15 * dir, 0] },
  times: [0, 0.4, 0.78, 1],
  ease: [OPEN, SWING_EASE, SWING_EASE],
  duration: 0.65,
});

const motion: IconMotionFile = {
  parts: {
    left: { pivot: [9.25, 14] },
    right: { pivot: [14.75, 14] },
  },
  steps: [
    [
      { part: "left", ...spread(-1) },
      { part: "right", ...spread(1) },
    ],
  ],
  // At 1.25 the brackets' points (stroke included) come within a quarter
  // unit of the page's inner edge.
  intensity: { min: 0.5, max: 1.25 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
