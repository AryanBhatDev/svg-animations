import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// printer: it prints a page. The sheet hanging from the output slot (its
// sides and bottom edge, one part) is the actor; the body, the paper in the
// feed, the slot and the stubs of the sheet inside the body are the stage and
// hold still. The sheet's sides are collinear with the stubs and overlap them
// by 2.25 at rest, so the sheet slides further out of the slot without a gap
// (same-colour overlap is invisible). It feeds out, holds, draws back in a
// hair past rest and settles. A translate only, so no stroke changes weight.
//
// Timing: an ease-out feed (the rollers push it, then it slows), a short
// hold, an in-out draw back and a settle onto the static frame, so a loop
// repeats with no seam.
const FEED: CubicBezier = [0.25, 0.6, 0.35, 1];
const BACK: CubicBezier = [0.45, 0, 0.35, 1];
const SETTLE: CubicBezier = [0.3, 0.7, 0.3, 1];

const motion: IconMotionFile = {
  parts: {
    paper: { pivot: [12, 14] },
  },
  steps: [
    [
      {
        part: "paper",
        keyframes: { y: [0, 1.25, 1.25, -0.12, 0] },
        times: [0, 0.38, 0.52, 0.86, 1],
        ease: [FEED, BACK, BACK, SETTLE],
        duration: 0.85,
      },
    ],
  ],
  // At 1.6 the sheet's bottom (stroke included) is a quarter unit inside the
  // box and its sides still overlap the stubs.
  intensity: { min: 0.5, max: 1.6 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
