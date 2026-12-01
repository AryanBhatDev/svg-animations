import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// calculator: a sum is keyed in. The four operator keys (plus, minus, times,
// equals, one part) are the actor; the case and the display are the stage and
// hold still. The keys press down together, a short sharp travel, then spring
// back up a hair past rest and settle. Seen from the front, a press reads as
// the keys dipping. A translate only, so no stroke changes weight.
//
// Timing: a quick ease-out press (a finger strike), an in-out spring back
// that passes rest, and a settle onto the static frame, so a loop repeats
// with no seam.
const PRESS: CubicBezier = [0.2, 0.7, 0.4, 1];
const SPRING: CubicBezier = [0.45, 0, 0.35, 1];
const SETTLE: CubicBezier = [0.3, 0.7, 0.3, 1];

const motion: IconMotionFile = {
  parts: {
    keys: { pivot: [12, 15] },
  },
  steps: [
    [
      {
        part: "keys",
        keyframes: { y: [0, 0.6, -0.15, 0] },
        times: [0, 0.25, 0.65, 1],
        ease: [PRESS, SPRING, SETTLE],
        duration: 0.55,
      },
    ],
  ],
  // At 1.5 the bottom keys (stroke included) stay half a unit clear of the
  // case's bottom edge, and the top keys clear the display.
  intensity: { min: 0.5, max: 1.5 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
