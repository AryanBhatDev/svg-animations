import type { CubicBezier } from "@/lib/engine";
import { SWING_EASE } from "@/lib/engine/runtime-constants.generated";
import type { IconMotionFile } from "@/lib/icons/source";

// log-out: the arrow leaves through the door. The arrow is the actor; the
// door frame is the stage and holds still. The arrow draws back half a unit
// into the doorway, slides 1.75 out to the right, away from the door, and
// comes back to rest (arrow-right's travel, against a door).
//
// Timing: the draw-back is an in-out; the slide out is an impulse, fast off
// the mark and slowing at its furthest; the return is an in-out onto the
// static frame, so a loop repeats with no seam.
const DART: CubicBezier = [0.2, 0.9, 0.3, 1];

const motion: IconMotionFile = {
  parts: {
    arrow: { pivot: [14.5, 12] },
  },
  steps: [
    [
      {
        part: "arrow",
        keyframes: { x: [0, -0.5, 1.75, 0] },
        times: [0, 0.25, 0.55, 1],
        ease: [SWING_EASE, DART, SWING_EASE],
        duration: 0.7,
      },
    ],
  ],
  // Past 1.5 the slide would carry the tip's stroke out of the 24×24 box.
  intensity: { min: 0.5, max: 1.5 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
