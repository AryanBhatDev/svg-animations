import type { CubicBezier } from "@/lib/engine";
import { SWING_EASE } from "@/lib/engine/runtime-constants.generated";
import type { IconMotionFile } from "@/lib/icons/source";

// qr-code: it is read. The whole code (three finder squares, their centre dots
// and the data marks, one part) is the actor; there is no stage. It swells 4%
// about its centre, as a scanner locks onto it, dips a hair under and settles.
// The scale is kept that small so the strokes stay at their weight (1.5 goes
// to ~1.56 for an instant).
//
// Timing: an impulse swell, an in-out return a touch past rest and a settle
// onto the static frame, so a loop repeats with no seam.
const SWELL: CubicBezier = [0.25, 0.7, 0.4, 1];
const BACK: CubicBezier = [0.45, 0, 0.35, 1];

const motion: IconMotionFile = {
  parts: {
    code: { pivot: [12, 12] },
  },
  steps: [
    [
      {
        part: "code",
        keyframes: { scale: [1, 1.04, 0.99, 1] },
        times: [0, 0.35, 0.72, 1],
        ease: [SWELL, BACK, SWING_EASE],
        duration: 0.6,
      },
    ],
  ],
  // At 1.5 the swell is 6% (stroke ~1.59), the code still well inside the box.
  intensity: { min: 0.5, max: 1.5 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
