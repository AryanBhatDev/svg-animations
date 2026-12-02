import type { CubicBezier } from "@/lib/engine";
import { SWING_EASE } from "@/lib/engine/runtime-constants.generated";
import type { IconMotionFile } from "@/lib/icons/source";

// file-archive: the zip is opened and closed. The zipper's slider is the
// actor; the page (outline and dog-ear) and the zipper's teeth are the stage
// and hold still. The slider is pulled straight down the page, away from the
// teeth, holds a moment, and is pulled back up to the end of the teeth,
// stopping a hair past it and settling. A translate only, so no stroke
// changes weight.
//
// Timing: each pull is an in-out, a hand drawing the slider along its track;
// the hold lets the opened zip read; the pull back overshoots by a hair (the
// slider meets the teeth) and the last leg eases onto the static frame, so a
// loop repeats with no seam.
const PULL: CubicBezier = [0.55, 0, 0.3, 1];
const HOLD: CubicBezier = [0, 0, 1, 1];

const motion: IconMotionFile = {
  parts: {
    slider: { pivot: [10.5, 12.25] },
  },
  steps: [
    [
      {
        part: "slider",
        keyframes: { y: [0, 2, 2, -0.15, 0] },
        times: [0, 0.38, 0.5, 0.86, 1],
        ease: [PULL, HOLD, PULL, SWING_EASE],
        duration: 0.8,
      },
    ],
  ],
  // At 1.5 the slider travels 3: its bottom (stroke included) stays a quarter
  // unit inside the page's bottom edge.
  intensity: { min: 0.5, max: 1.5 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
