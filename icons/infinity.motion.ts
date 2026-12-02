import type { CubicBezier } from "@/lib/engine";
import { SWING_EASE } from "@/lib/engine/runtime-constants.generated";
import type { IconMotionFile } from "@/lib/icons/source";

// infinity: it goes on forever. The figure of eight on its side (one
// continuous loop, one part) is the actor; there is no stage. It rocks
// gently side to side on its crossing, [12, 12], like a see-saw that never
// stops: down to the left, across to the right, and back level. The rock is
// small and even, an endless sway rather than a struck swing.
//
// Timing: a sine ease out of rest, a pendulum swing across, and an ease back
// to level onto the static frame. The rock is symmetric about level, so a
// loop repeats as one continuous sway with no seam.
const OUT: CubicBezier = [0.37, 0, 0.63, 1];
const HOME: CubicBezier = [0.37, 0, 0.3, 1];

const motion: IconMotionFile = {
  parts: {
    infinity: { pivot: [12, 12] },
  },
  steps: [
    [
      {
        part: "infinity",
        keyframes: { rotate: [0, -6, 6, 0] },
        times: [0, 0.25, 0.75, 1],
        ease: [OUT, SWING_EASE, HOME],
        duration: 0.9,
      },
    ],
  ],
  // At 2 (12°) the loops' outer ends (stroke included) stay inside the box.
  intensity: { min: 0.5, max: 2 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
