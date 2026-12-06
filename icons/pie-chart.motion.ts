import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// pie-chart: a share is singled out. The top-right quarter (its arc and its
// two radii, one part) is the actor; the rest of the pie is the stage and
// holds still. At rest the slice sits flush in the pie, its radii lying on
// the pie's own. It pulls straight out along its bisector (45°, away from the
// centre) by a unit and a half, holds a beat, slides back in a hair past its
// place and settles. A translate only, so no stroke changes weight.
//
// Timing: an ease-out pull (quick off the pie, slowing as it comes clear), a
// short hold, an in-out slide back and a settle onto the static frame, so a
// loop repeats with no seam.
const PULL: CubicBezier = [0.25, 0.6, 0.35, 1];
const BACK: CubicBezier = [0.45, 0, 0.35, 1];
const SETTLE: CubicBezier = [0.3, 0.7, 0.3, 1];
const out = [0, 1.5, 1.5, -0.12, 0].map((d) => d * Math.SQRT1_2);

const motion: IconMotionFile = {
  parts: {
    slice: { pivot: [11.5, 12.5] },
  },
  steps: [
    [
      {
        part: "slice",
        keyframes: { x: out, y: out.map((v) => -v) },
        times: [0, 0.36, 0.5, 0.86, 1],
        ease: [PULL, BACK, BACK, SETTLE],
        duration: 0.8,
      },
    ],
  ],
  // At 2 the slice's arc (stroke included) is under a unit inside the top and
  // right edges.
  intensity: { min: 0.5, max: 2 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
