import type { CubicBezier } from "@/lib/engine";
import { SWING_EASE } from "@/lib/engine/runtime-constants.generated";
import type { IconMotionFile } from "@/lib/icons/source";

// filter: pouring through. The funnel is the actor: it tips to the right on
// its neck ([12, 13.25]), as if something is being poured through it, holds
// the tilt for a beat, then rights itself, swinging a little past upright and
// settling. There is no stage.
//
// Timing: tipped with an in-out (it is set down at an angle, not flung),
// a short held beat, then a swing back that eases through a small overshoot
// onto the static frame, so a loop repeats with no seam.
const TIP: CubicBezier = [0.4, 0, 0.3, 1];

const motion: IconMotionFile = {
  parts: {
    funnel: { pivot: [12, 13.25] },
  },
  steps: [
    [
      {
        part: "funnel",
        keyframes: { rotate: [0, 12, 11, -3, 0] },
        times: [0, 0.32, 0.5, 0.78, 1],
        ease: [TIP, SWING_EASE, SWING_EASE, SWING_EASE],
        duration: 0.8,
      },
    ],
  ],
  // At 1.5 (18°) the raised rim corner (stroke included) stays about a unit
  // inside the box.
  intensity: { min: 0.5, max: 1.5 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
