import type { CubicBezier } from "@/lib/engine";
import { SWING_EASE } from "@/lib/engine/runtime-constants.generated";
import type { IconMotionFile } from "@/lib/icons/source";

// eraser: it rubs something out. The eraser block (with its band, one part)
// is the actor; the line it sits on is the stage and holds still. It rubs
// back and forth along the line, two quick scrubs right and left, the last
// shorter, and comes home: a hand rubbing out a mark. Pure translation along
// the line, so the block's bottom stays on it.
//
// Timing: five even strokes, as a hand keeps its rhythm; the first leaves
// rest quickly, the middle ones turn round at each end (a swing), and the
// last eases out onto the static frame, so a loop repeats with no seam.
const START: CubicBezier = [0.3, 0.7, 0.4, 1];
const SETTLE: CubicBezier = [0.4, 0, 0.2, 1];

const motion: IconMotionFile = {
  parts: {
    eraser: { pivot: [10, 20.75] },
  },
  steps: [
    [
      {
        part: "eraser",
        keyframes: { x: [0, 1, -1, 1, -0.5, 0] },
        times: [0, 0.2, 0.4, 0.6, 0.8, 1],
        ease: [START, SWING_EASE, SWING_EASE, SWING_EASE, SETTLE],
        duration: 0.8,
      },
    ],
  ],
  // At 2 the block's left corner (stroke included) stays over half a unit
  // inside the box and its right corner about the same on the right.
  intensity: { min: 0.5, max: 2 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
