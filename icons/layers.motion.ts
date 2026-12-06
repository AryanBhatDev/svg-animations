import type { CubicBezier } from "@/lib/engine";
import { SWING_EASE } from "@/lib/engine/runtime-constants.generated";
import type { IconMotionFile } from "@/lib/icons/source";

// layers: the stack is fanned open to show its levels. The top and bottom
// sheets are the actors; the middle sheet is the stage and holds still. The
// sheets spread apart vertically, the top one lifting and the bottom one
// dropping a unit away from the middle, then stack back down onto it, give a
// small rebound away from it and settle. They only travel, so their strokes
// keep their weight.
//
// Timing: the spread is an impulse that brakes at its widest; the stack back
// is an ease-in, falling onto the middle sheet; the rebound is a short
// ease-out and the last leg eases onto the static frame, so a loop repeats
// with no seam. Both sheets share the keys, mirrored.
const SPREAD: CubicBezier = [0.2, 0.85, 0.3, 1];
const FALL: CubicBezier = [0.5, 0, 0.8, 0.5];
const REBOUND: CubicBezier = [0.2, 0.6, 0.4, 1];
const d = [0, 1, 0, 0.15, 0];
const sheet = (dir: 1 | -1) => ({
  keyframes: { y: d.map((v) => v * dir) },
  times: [0, 0.38, 0.68, 0.84, 1],
  ease: [SPREAD, FALL, REBOUND, SWING_EASE],
  duration: 0.7,
});

const motion: IconMotionFile = {
  parts: {
    top: { pivot: [12, 8] },
    bottom: { pivot: [12, 18.25] },
  },
  steps: [
    [
      { part: "top", ...sheet(-1) },
      { part: "bottom", ...sheet(1) },
    ],
  ],
  // At 2 the top sheet's point (stroke included) is 0.75 from the box's top
  // and the bottom sheet's 0.75 from its bottom.
  intensity: { min: 0.5, max: 2 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
