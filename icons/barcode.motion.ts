import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// barcode: it is scanned. The bars are the stage and hold still; the scan line
// across them (a little wider than the bars, resting across their middle) is
// the actor. It sweeps down to the bars' lower end, up the whole code to their
// upper end, and back down to the middle, so every bar is crossed both ways. A
// translate only, so no stroke changes weight.
//
// Timing: three in-out legs (the line turns round at each end), the long
// middle sweep taking twice as long as the half sweeps, and the last leg
// eases onto the static frame, so a loop repeats with no seam.
//
// No intensity: the distance is the bars' height (the line stops 0.25 inside
// their ends).
const SWEEP: CubicBezier = [0.45, 0, 0.55, 1];
const LAND: CubicBezier = [0.45, 0, 0.3, 1];

const motion: IconMotionFile = {
  parts: {
    line: { pivot: [12, 12] },
  },
  steps: [
    [
      {
        part: "line",
        keyframes: { y: [0, 6, -6, 0] },
        times: [0, 0.25, 0.75, 1],
        ease: [SWEEP, SWEEP, LAND],
        duration: 0.9,
      },
    ],
  ],
  seamless: true,
  dials: { intensity: false, loop: true },
};

export default motion;
