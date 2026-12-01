import type { CubicBezier } from "@/lib/engine";
import { SWING_EASE } from "@/lib/engine/runtime-constants.generated";
import type { IconMotionFile } from "@/lib/icons/source";

// arrow-up: the arrow travels its way, up. The whole arrow (shaft and head) is
// the actor; there is no stage. It dips a unit to gather itself, darts two
// units up, the way it points, and coasts back to rest (arrow-right's travel,
// turned a quarter).
//
// Timing: the dip is a gentle in-out; the dart is an impulse, fast off the
// mark and slowing as it reaches its highest point; the return is an in-out
// that settles onto the static frame, so a loop repeats it seamlessly.
const DART: CubicBezier = [0.2, 0.9, 0.3, 1];

const motion: IconMotionFile = {
  parts: {
    arrow: { pivot: [12, 12] },
  },
  steps: [
    [
      {
        part: "arrow",
        keyframes: { y: [0, 1, -2, 0] },
        times: [0, 0.25, 0.55, 1],
        ease: [SWING_EASE, DART, SWING_EASE],
        duration: 0.65,
      },
    ],
  ],
  // Past 2 the dart would carry the tip's stroke out of the top of the box.
  intensity: { min: 0.5, max: 2 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
