import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// monitor: its screen is raised on a height-adjustable stand. The screen and
// the upper half of the neck (one part) are the actor; the lower neck and the
// foot are the stage and hold still. The neck telescopes: its two halves are
// collinear and overlap by 2.25 units at rest, so the screen can rise without
// a gap opening in the column (same-colour overlap is invisible). It rises a
// little, holds, comes back down a hair past rest and settles. A translate
// only, so no stroke changes weight.
//
// Timing: an in-out rise that arrives softly, a short hold, an in-out return
// and a settle onto the static frame, so a loop repeats with no seam.
const RISE: CubicBezier = [0.45, 0, 0.25, 1];
const SETTLE: CubicBezier = [0.3, 0.7, 0.3, 1];

const motion: IconMotionFile = {
  parts: {
    screen: { pivot: [12, 15.75] },
  },
  steps: [
    [
      {
        part: "screen",
        keyframes: { y: [0, -1.25, -1.25, 0.12, 0] },
        times: [0, 0.36, 0.5, 0.84, 1],
        ease: [RISE, RISE, RISE, SETTLE],
        duration: 0.8,
      },
    ],
  ],
  // At 1.6 the raised screen's top (stroke included) is 1 inside the box and
  // the neck halves still overlap by a quarter unit.
  intensity: { min: 0.5, max: 1.6 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
