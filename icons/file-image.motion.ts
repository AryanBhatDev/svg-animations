import type { CubicBezier } from "@/lib/engine";
import { SWING_EASE } from "@/lib/engine/runtime-constants.generated";
import type { IconMotionFile } from "@/lib/icons/source";

// file-image: the picture on the page bounces. The little mountain is the
// actor; the page (outline and dog-ear) and the sun are the stage and hold
// still. The mountain hops a unit up the page, falls back onto its baseline,
// gives one small rebound and lands. A translate only, so no stroke changes
// weight.
//
// Told apart from image (its sun rises and sets over still hills): here the
// hills themselves bounce, once, and the sun stays put.
//
// Timing: the hop is an impulse that slows at the top (an ease-out); the fall
// gathers speed into the landing (an ease-in); the rebound is a short coast
// and the last leg eases onto the static frame, so a loop repeats with no
// seam.
const HOP: CubicBezier = [0.2, 0.8, 0.35, 1];
const FALL: CubicBezier = [0.6, 0, 0.9, 0.5];
const REBOUND: CubicBezier = [0.3, 0.7, 0.4, 1];

const motion: IconMotionFile = {
  parts: {
    mountain: { pivot: [12, 17.5] },
  },
  steps: [
    [
      {
        part: "mountain",
        keyframes: { y: [0, -1, 0, -0.2, 0] },
        times: [0, 0.38, 0.68, 0.84, 1],
        ease: [HOP, FALL, REBOUND, SWING_EASE],
        duration: 0.65,
      },
    ],
  ],
  // At 1.4 the mountain hops 1.4: its peak's stroke still clears the sun's
  // by about half a unit.
  intensity: { min: 0.5, max: 1.4 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
