import type { CubicBezier } from "@/lib/engine";
import { SWING_EASE } from "@/lib/engine/runtime-constants.generated";
import type { IconMotionFile } from "@/lib/icons/source";

// ticket: it is torn at the stub. The ticket's main body and the perforation
// dashes are the stage and hold still; the stub (the outline right of the
// perforation, open on its torn side, one part) is the actor. It tips away
// about the perforation's foot [15, 18.25], where its bottom edge meets the
// body's, so a wedge opens along the dashes from the top, as when a stub is
// pulled to tear; then it swings back shut and settles. A turn only, so no
// stroke changes weight.
//
// Timing: an impulse tear, a SWING back a little past shut and a pendulum
// settle onto the static frame, so a loop repeats with no seam.
const TEAR: CubicBezier = [0.25, 0.8, 0.4, 1];

const motion: IconMotionFile = {
  parts: {
    stub: { pivot: [15, 18.25] },
  },
  steps: [
    [
      {
        part: "stub",
        keyframes: { rotate: [0, 7, -1.2, 0.3, 0] },
        times: [0, 0.34, 0.68, 0.85, 1],
        ease: [TEAR, SWING_EASE, SWING_EASE, SWING_EASE],
        duration: 0.75,
      },
    ],
  ],
  // At 1.5 the stub tips 10.5°: its top corner (stroke included) stays 0.3
  // inside the right edge.
  intensity: { min: 0.5, max: 1.5 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
