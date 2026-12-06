import { SWING_EASE } from "@/lib/engine/runtime-constants.generated";
import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// pencil: editing, a pencil scribbling. The whole pencil is the actor (there
// is no stage): it scribbles a short stroke on its tip, right a unit, back
// left past home, right again by half, and home, the way a hand scrubs a
// pencil back and forth across a line.
//
// Timing: four even strokes, as a hand keeps its rhythm; the first leaves
// rest quickly, the middle ones turn round at each end (a swing), and the
// last eases out onto the static frame, so a loop repeats with no seam.
const START: CubicBezier = [0.3, 0.7, 0.4, 1];
const SETTLE: CubicBezier = [0.4, 0, 0.2, 1];

const motion: IconMotionFile = {
  parts: {
    pencil: { pivot: [4, 20] },
  },
  steps: [
    [
      {
        part: "pencil",
        keyframes: { x: [0, 1, -1, 0.5, 0] },
        times: [0, 0.25, 0.5, 0.75, 1],
        ease: [START, SWING_EASE, SWING_EASE, SETTLE],
        duration: 0.7,
      },
    ],
  ],
  // At 2 the tip (stroke included) comes within about a unit of the box's
  // left edge and the cap within a third of a unit of its right.
  intensity: { min: 0.5, max: 2 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
