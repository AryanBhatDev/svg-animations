import type { CubicBezier } from "@/lib/engine";
import { SWING_EASE } from "@/lib/engine/runtime-constants.generated";
import type { IconMotionFile } from "@/lib/icons/source";

// external-link: the link opens elsewhere. The arrow is the actor: it lifts a
// unit and a quarter out of the box's open corner along its diagonal, up and
// to the right, and drops back in, settling a touch past home before it rests.
// The box is the stage and holds still (it is not a part).
//
// Timing: the lift is an impulse that slows at its furthest point; the drop
// back is an in-out that dips a quarter unit into the box and eases out of
// that onto the static frame, so a loop repeats with no seam.
const LIFT: CubicBezier = [0.2, 0.9, 0.3, 1];
const SETTLE: CubicBezier = [0.33, 0, 0.2, 1];
const times = [0, 0.4, 0.75, 1];
const ease = [LIFT, SWING_EASE, SETTLE];

const motion: IconMotionFile = {
  parts: {
    arrow: { pivot: [15.5, 8.5] },
  },
  steps: [
    [
      {
        part: "arrow",
        keyframes: { x: [0, 1.25, -0.25, 0], y: [0, -1.25, 0.25, 0] },
        times,
        ease,
        duration: 0.7,
      },
    ],
  ],
  // At 1.5 the head's corner (stroke included) comes within about 1.4 units
  // of the 24×24 box's edge; further and it would crowd it.
  intensity: { min: 0.5, max: 1.5 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
