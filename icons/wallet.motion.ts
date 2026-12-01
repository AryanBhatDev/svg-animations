import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// wallet: it is opened. The clasp flap on the wallet's right side is the
// actor; the body and the pocket strip along its top are the stage and hold
// still. The flap folds over the right edge from its top corner (21.25,
// 11.75), so that corner is its hinge: it lifts open, its free rounded end
// tipping up about 12°, holds a beat, closes back down a hair past rest and
// settles. Its lower end swings inward over the body's edge, never out past
// it. A rotation only, so no stroke changes weight.
//
// Timing: an ease-out lift (a flick of the thumb, slowing as it opens), a
// short hold, an in-out close and a settle onto the static frame, so a loop
// repeats with no seam.
const LIFT: CubicBezier = [0.25, 0.6, 0.35, 1];
const CLOSE: CubicBezier = [0.45, 0, 0.35, 1];
const SETTLE: CubicBezier = [0.3, 0.7, 0.3, 1];

const motion: IconMotionFile = {
  parts: {
    flap: { pivot: [21.25, 11.75] },
  },
  steps: [
    [
      {
        part: "flap",
        keyframes: { rotate: [0, 12, 12, -1, 0] },
        times: [0, 0.36, 0.5, 0.86, 1],
        ease: [LIFT, CLOSE, CLOSE, SETTLE],
        duration: 0.8,
      },
    ],
  ],
  // At 1.5 the flap tips 18°, its free end about 1.6 above rest.
  intensity: { min: 0.5, max: 1.5 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
