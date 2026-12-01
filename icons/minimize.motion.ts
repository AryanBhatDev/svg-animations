import type { CubicBezier } from "@/lib/engine";
import { SWING_EASE } from "@/lib/engine/runtime-constants.generated";
import type { IconMotionFile } from "@/lib/icons/source";

// minimize: the view shrinks. The four corners are the actors; there is no
// stage. Each pulls a unit inwards along its own diagonal, towards the
// centre, as a window shrinking out of full screen, then they ease back out a
// hair past rest and settle. The corners only travel, so their strokes keep
// their weight.
//
// Timing: the pull is an impulse (quick, slowing at its tightest); the return
// is an in-out with a small overshoot and the last leg eases onto the static
// frame, so a loop repeats with no seam. maximize is the same motion outwards.
const PULL: CubicBezier = [0.2, 0.85, 0.3, 1];
const RETURN: CubicBezier = [0.45, 0, 0.3, 1];
const times = [0, 0.4, 0.78, 1];
const ease = [PULL, RETURN, SWING_EASE];
const inward = [0, 1, -0.15, 0];
const outward = inward.map((v) => -v);

const motion: IconMotionFile = {
  parts: {
    "top-left": { pivot: [8.5, 8.5] },
    "top-right": { pivot: [15.5, 8.5] },
    "bottom-right": { pivot: [15.5, 15.5] },
    "bottom-left": { pivot: [8.5, 15.5] },
  },
  steps: [
    [
      { part: "top-left", keyframes: { x: inward, y: inward }, times, ease, duration: 0.65 },
      { part: "top-right", keyframes: { x: outward, y: inward }, times, ease, duration: 0.65 },
      { part: "bottom-right", keyframes: { x: outward, y: outward }, times, ease, duration: 0.65 },
      { part: "bottom-left", keyframes: { x: inward, y: outward }, times, ease, duration: 0.65 },
    ],
  ],
  // At 2 the corner bends sit at 10.5 and 13.5, leaving a 1.5 gap between
  // their strokes across the centre.
  intensity: { min: 0.5, max: 2 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
