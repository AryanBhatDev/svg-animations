import type { CubicBezier } from "@/lib/engine";
import { SWING_EASE } from "@/lib/engine/runtime-constants.generated";
import type { IconMotionFile } from "@/lib/icons/source";

// inbox: something arrives. The tray (outline and its well, one part) is the
// actor, reacting to an unseen arrival: it is knocked down a unit as the item
// lands in it, as a tray on a spring gives under a drop, then rises back, a
// hair past rest, and settles. A translate only, so no stroke changes weight.
//
// Timing: the knock is an impulse (fast, slowing at the bottom); the rise is
// an in-out; the settle swings onto the static frame, so a loop repeats with
// no seam.
const KNOCK: CubicBezier = [0.2, 0.9, 0.35, 1];
const RISE: CubicBezier = [0.45, 0, 0.55, 1];

const motion: IconMotionFile = {
  parts: {
    tray: { pivot: [12, 19.75] },
  },
  steps: [
    [
      {
        part: "tray",
        keyframes: { y: [0, 1, -0.15, 0] },
        times: [0, 0.22, 0.7, 1],
        ease: [KNOCK, RISE, SWING_EASE],
        duration: 0.6,
      },
    ],
  ],
  // At 2 the dipped tray's bottom (stroke included) is 1.5 inside the box.
  intensity: { min: 0.5, max: 2 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
