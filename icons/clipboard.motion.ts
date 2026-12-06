import type { CubicBezier } from "@/lib/engine";
import { SWING_EASE } from "@/lib/engine/runtime-constants.generated";
import type { IconMotionFile } from "@/lib/icons/source";

// clipboard: its clip snaps shut. The clip is the actor; the board is the
// stage and holds still. The clip lifts open against its spring, then snaps
// down onto the board, a hair past rest (it bites the paper), and settles.
// Its lower half always overlaps the board's top edge, so the gap in that
// edge stays covered. A translate only, so no stroke changes weight.
//
// Timing: an in-out lift, a short ease-in snap into the impact, then a swing
// onto the static frame, so a loop repeats with no seam.
const LIFT: CubicBezier = [0.45, 0, 0.3, 1];
const SNAP: CubicBezier = [0.6, 0, 0.9, 0.5];

const motion: IconMotionFile = {
  parts: {
    clip: { pivot: [12, 7] },
  },
  steps: [
    [
      {
        part: "clip",
        keyframes: { y: [0, -1.25, 0.25, -0.05, 0] },
        times: [0, 0.42, 0.56, 0.78, 1],
        ease: [LIFT, SNAP, SWING_EASE, SWING_EASE],
        duration: 0.65,
      },
    ],
  ],
  // At 1.5 the lifted clip's top (stroke included) is about 0.4 inside the
  // box and its bottom is still below the board's top edge.
  intensity: { min: 0.5, max: 1.5 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
