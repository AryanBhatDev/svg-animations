import type { CubicBezier } from "@/lib/engine";
import { SWING_EASE } from "@/lib/engine/runtime-constants.generated";
import type { IconMotionFile } from "@/lib/icons/source";

// menu: the bars gather, a menu about to open. The top and bottom bars are the
// actors; the middle bar is the stage they press towards and holds still. They
// close in on it together, then spread back apart, carrying a hair past rest
// before they settle.
//
// Timing: the press is quick and slows as the bars meet (an ease-out); the
// spread releases with a soft overshoot and the last leg is an in-out onto the
// static frame, so a loop repeats with no seam.
const PRESS: CubicBezier = [0.3, 0.8, 0.4, 1];
const RELEASE: CubicBezier = [0.35, 0, 0.25, 1];
const times = [0, 0.35, 0.7, 1];
const ease = [PRESS, RELEASE, SWING_EASE];

const motion: IconMotionFile = {
  parts: {
    top: { pivot: [12, 6.5] },
    bottom: { pivot: [12, 17.5] },
  },
  steps: [
    [
      { part: "top", keyframes: { y: [0, 1.75, -0.4, 0] }, times, ease, duration: 0.6 },
      { part: "bottom", keyframes: { y: [0, -1.75, 0.4, 0] }, times, ease, duration: 0.6 },
    ],
  ],
  // At 2 the outer bars come within half a unit of the middle one; further and
  // their strokes would touch it.
  intensity: { min: 0.5, max: 2 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
