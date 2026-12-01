import type { CubicBezier } from "@/lib/engine";
import { SWING_EASE } from "@/lib/engine/runtime-constants.generated";
import type { IconMotionFile } from "@/lib/icons/source";

// log-in: the arrow goes in through the door. The arrow is the actor; the
// door frame is the stage and holds still (log-out mirrored: the door on the
// right, the arrow pointing into it). The arrow draws back half a unit, slides
// 1.75 to the right, in through the doorway towards the door's back wall, and
// comes back to rest (log-out's travel, the other way).
//
// Timing: the draw-back is an in-out; the slide in is an impulse, fast off
// the mark and slowing at its furthest; the return is an in-out onto the
// static frame, so a loop repeats with no seam.
const DART: CubicBezier = [0.2, 0.9, 0.3, 1];

const motion: IconMotionFile = {
  parts: {
    arrow: { pivot: [9.25, 12] },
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
  // At 1.5 the tip's stroke stops about a unit short of the door's back wall.
  intensity: { min: 0.5, max: 1.5 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
