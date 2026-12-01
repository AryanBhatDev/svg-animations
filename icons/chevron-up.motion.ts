import type { CubicBezier } from "@/lib/engine";
import { SWING_EASE } from "@/lib/engine/runtime-constants.generated";
import type { IconMotionFile } from "@/lib/icons/source";

// chevron-up: the chevron folds the content away. The chevron is the actor;
// there is no stage. It lifts a unit and a half, the way it points, and comes
// back to rest (chevron-down's dip, mirrored).
//
// Timing: the lift is an impulse, fast off the mark and slowing at its
// highest point; the return is an in-out that settles onto the static frame,
// so a loop repeats with no seam.
const NUDGE: CubicBezier = [0.2, 0.9, 0.3, 1];

const motion: IconMotionFile = {
  parts: {
    chevron: { pivot: [12, 11.75] },
  },
  steps: [
    [
      {
        part: "chevron",
        keyframes: { y: [0, -1.5, 0] },
        times: [0, 0.4, 1],
        ease: [NUDGE, SWING_EASE],
        duration: 0.55,
      },
    ],
  ],
  intensity: { min: 0.5, max: 2 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
