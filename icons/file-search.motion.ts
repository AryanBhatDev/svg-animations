import type { CubicBezier } from "@/lib/engine";
import { SWING_EASE } from "@/lib/engine/runtime-constants.generated";
import type { IconMotionFile } from "@/lib/icons/source";

// file-search: the page is read through a glass. The small magnifier (lens
// and handle) is the actor; the page (outline and dog-ear) is the stage and
// holds still. The glass scans across the page, two units to the right along
// a line, the way a reader runs a lens along the text, pauses at the line's
// end, and slides back to where it started, a hair past, and settles.
//
// Told apart from search (whose glass lifts and sweeps left then right, a
// pendulum about its place): this glass stays on the page and reads one way,
// level, then returns.
//
// Timing: the scan out is an in-out; the pause lets it read; the return is an
// in-out a little quicker, and the last leg eases onto the static frame, so a
// loop repeats with no seam.
const SCAN: CubicBezier = [0.45, 0, 0.55, 1];
const HOLD: CubicBezier = [0, 0, 1, 1];
const BACK: CubicBezier = [0.5, 0, 0.4, 1];

const motion: IconMotionFile = {
  parts: {
    glass: { pivot: [10.5, 13.5] },
  },
  steps: [
    [
      {
        part: "glass",
        keyframes: { x: [0, 2, 2, -0.1, 0] },
        times: [0, 0.42, 0.54, 0.88, 1],
        ease: [SCAN, HOLD, BACK, SWING_EASE],
        duration: 0.85,
      },
    ],
  ],
  // At 1.25 the handle's cap stops a third of a unit inside the page's right side.
  intensity: { min: 0.5, max: 1.25 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
