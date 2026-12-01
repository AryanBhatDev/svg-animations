import type { CubicBezier } from "@/lib/engine";
import { SWING_EASE } from "@/lib/engine/runtime-constants.generated";
import type { IconMotionFile } from "@/lib/icons/source";

// download: the arrow drops into the tray. The arrow is the actor: it lifts a
// unit, falls two units into the tray and rises back to rest. The tray is the
// stage; it only reacts, giving half a unit as the arrow lands and springing
// back, smaller and shorter than the drop.
//
// Timing: the lift is an in-out; the fall accelerates into the impact (an
// ease-in); the rise coasts out to a stop on the static frame. The tray's give
// starts on the impact (55% of the arrow's 0.65 s) and is over before the
// arrow is home, so a loop repeats with no seam.
const FALL: CubicBezier = [0.55, 0, 0.85, 0.4];
const RISE: CubicBezier = [0.22, 1, 0.36, 1];
const GIVE: CubicBezier = [0.3, 0.9, 0.5, 1];

const motion: IconMotionFile = {
  parts: {
    arrow: { pivot: [12, 9.5] },
    tray: { pivot: [12, 19.75] },
  },
  steps: [
    [
      {
        part: "arrow",
        keyframes: { y: [0, -1, 2, 0] },
        times: [0, 0.3, 0.55, 1],
        ease: [SWING_EASE, FALL, RISE],
        duration: 0.65,
      },
      {
        part: "tray",
        keyframes: { y: [0, 0.5, 0] },
        times: [0, 0.35, 1],
        ease: [GIVE, SWING_EASE],
        duration: 0.25,
        delay: 0.36,
      },
    ],
  ],
  // Past 1.5 the arrow's tip would reach the tray's floor.
  intensity: { min: 0.5, max: 1.5 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
