import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// fingerprint: it is read. The scan line is the actor; the print (its four
// ridges) is the stage and holds still. At rest the line lies under the
// print like the edge of the reader's glass; it sweeps up across the ridges
// to the top of the print, as a sensor's light reads it, and sweeps back
// down onto its place. The line only travels, so it keeps its weight.
//
// Timing: each sweep is a driven in-out (a scanner's carriage starts and
// stops smoothly), with a short hold at the top as the read completes; the
// return eases onto the static frame, so a loop repeats with no seam. The
// travel is the print's height at any intensity (fixed), so there is no
// intensity dial.
const SWEEP: CubicBezier = [0.65, 0, 0.35, 1];
const HOLD: CubicBezier = [0, 0, 1, 1];

const motion: IconMotionFile = {
  parts: {
    scan: { pivot: [12, 21] },
  },
  steps: [
    [
      {
        part: "scan",
        keyframes: { y: [0, -15, -15, 0] },
        times: [0, 0.44, 0.54, 1],
        ease: [SWEEP, HOLD, SWEEP],
        duration: 0.9,
      },
    ],
  ],
  seamless: true,
  dials: { intensity: false, loop: true },
};

export default motion;
