import type { CubicBezier } from "@/lib/engine";
import { SWING_EASE } from "@/lib/engine/runtime-constants.generated";
import type { IconMotionFile } from "@/lib/icons/source";

// bookmark: it is tucked into a page. The ribbon is the actor and the whole
// icon; the page it slips into is implied below it. It slides 1.25 down, as
// if pushed in between the pages, rests there a beat, then rises back out to
// its place, lifting a hair past it and settling. A translate only, so the
// ribbon keeps its stroke weight.
//
// Timing: the tuck is a push that slows as the ribbon goes in (an ease-out);
// it holds; the return is an in-out that floats a touch past rest, and the
// last leg eases onto the static frame, so a loop repeats with no seam.
const TUCK: CubicBezier = [0.3, 0.7, 0.4, 1];
const LIFT: CubicBezier = [0.45, 0, 0.4, 1];

const motion: IconMotionFile = {
  parts: {
    ribbon: { pivot: [12, 3.25] },
  },
  steps: [
    [
      {
        part: "ribbon",
        keyframes: { y: [0, 1.25, 1.15, -0.15, 0] },
        times: [0, 0.3, 0.5, 0.82, 1],
        ease: [TUCK, SWING_EASE, LIFT, SWING_EASE],
        duration: 0.75,
      },
    ],
  ],
  // At 1.6 the ribbon's tails (stroke included) come within a unit of the
  // box's bottom edge.
  intensity: { min: 0.5, max: 1.6 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
