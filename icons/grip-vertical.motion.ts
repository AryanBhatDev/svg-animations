import type { CubicBezier } from "@/lib/engine";
import { SWING_EASE } from "@/lib/engine/runtime-constants.generated";
import type { IconMotionFile } from "@/lib/icons/source";

// grip-vertical: the handle is picked up. The six dots are one actor (the
// grip moves as a whole, like the row it drags); there is no stage. They lift
// a unit and a quarter, hang a beat as if held, and are set back down, a hair
// below rest, before they settle. They only travel, so the dots keep their
// size.
//
// Timing: the pick-up is an ease-out (quick off the surface, slowing as it
// rises); the set-down is an ease-in onto the surface, and the last leg eases
// onto the static frame, so a loop repeats with no seam.
const LIFT: CubicBezier = [0.25, 0.8, 0.35, 1];
const DROP: CubicBezier = [0.55, 0, 0.75, 0.6];

const motion: IconMotionFile = {
  parts: {
    dots: { pivot: [12, 12] },
  },
  steps: [
    [
      {
        part: "dots",
        keyframes: { y: [0, -1.25, -1.3, 0.12, 0] },
        times: [0, 0.35, 0.55, 0.82, 1],
        ease: [LIFT, SWING_EASE, DROP, SWING_EASE],
        duration: 0.75,
      },
    ],
  ],
  // At 2 the top dots' strokes sit 1.5 from the top edge.
  intensity: { min: 0.5, max: 2 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
