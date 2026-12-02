import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// battery-charging: it is charging. The cell and its terminal (battery's own
// cell) are the stage and hold still; the bolt inside (one part) is the actor.
// It swells a little and eases back, slowly, the way a charging light breathes
// while power flows in. One breath, no second beat (heart's lub-dub), no
// wiggle of the cell (battery) and no strike (zap). A small uniform scale
// about the bolt's own centre, so its stroke grows by a tenth at most.
//
// Timing: an in-out swell and an in-out return, each half the breath, so the
// last leg eases onto the static frame and a loop breathes again with no seam.
const BREATHE: CubicBezier = [0.45, 0, 0.55, 1];

const motion: IconMotionFile = {
  parts: {
    bolt: { pivot: [10.75, 12] },
  },
  steps: [
    [
      {
        part: "bolt",
        keyframes: { scale: [1, 1.1, 1] },
        times: [0, 0.45, 1],
        ease: [BREATHE, BREATHE],
        duration: 0.9,
      },
    ],
  ],
  // At 1.4 (scale 1.14) the bolt's tips (stroke included) still clear the
  // inside of the cell's top and bottom edges.
  intensity: { min: 0.5, max: 1.4 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
