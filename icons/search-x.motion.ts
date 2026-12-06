import type { CubicBezier } from "@/lib/engine";
import { SWING_EASE } from "@/lib/engine/runtime-constants.generated";
import type { IconMotionFile } from "@/lib/icons/source";

// search-x: it shakes its head, a search that found nothing. The whole glass
// (lens, handle and the cross inside it) is the actor; there is no stage. It
// shakes side to side, a quick "no": a sharp first kick left, then smaller
// swings each way, dying out onto rest.
//
// Timing: the kick is an impulse (fast off the mark); every later leg is a
// sine in-out, a decaying shake with an even beat. The last leg eases onto
// the static frame, so a loop repeats with no seam.
const KICK: CubicBezier = [0.2, 0.9, 0.35, 1];

const motion: IconMotionFile = {
  parts: {
    glass: { pivot: [10.75, 10.75] },
  },
  steps: [
    [
      {
        part: "glass",
        keyframes: { x: [0, -1.25, 1.1, -0.7, 0.3, 0] },
        times: [0, 0.16, 0.38, 0.6, 0.8, 1],
        ease: [KICK, SWING_EASE, SWING_EASE, SWING_EASE, SWING_EASE],
        duration: 0.6,
      },
    ],
  ],
  // At 2 the lens's left edge (stroke included) sits a unit and a quarter
  // inside the box and the handle's end three quarters of a unit.
  intensity: { min: 0.5, max: 2 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
