import type { CubicBezier } from "@/lib/engine";
import { SWING_EASE } from "@/lib/engine/runtime-constants.generated";
import type { IconMotionFile } from "@/lib/icons/source";

// play: it sets off. The triangle is the actor; there is no stage. It nudges a
// unit and a quarter forward, the way it points, as if pushed off, drifts a
// hair back past rest as the push fades, and settles.
//
// Timing: the nudge is an impulse, fast off the mark and slowing as it reaches
// its furthest point; the drift back is an in-out and the last leg eases onto
// the static frame, so a loop repeats with no seam.
const PUSH: CubicBezier = [0.2, 0.9, 0.3, 1];
const BACK: CubicBezier = [0.45, 0, 0.35, 1];

const motion: IconMotionFile = {
  parts: {
    triangle: { pivot: [12, 12] },
  },
  steps: [
    [
      {
        part: "triangle",
        keyframes: { x: [0, 1.25, -0.2, 0] },
        times: [0, 0.35, 0.75, 1],
        ease: [PUSH, BACK, SWING_EASE],
        duration: 0.6,
      },
    ],
  ],
  // At 2 the tip's stroke reaches 22.75; there is room to spare.
  intensity: { min: 0.5, max: 2 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
