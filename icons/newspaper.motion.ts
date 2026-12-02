import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// newspaper: the paper is opened a little. The front page (outline, picture
// and lines) is the stage and holds still; the actor is the back page, the
// narrow fold showing at the left. It is hinged where the two pages meet,
// the curl at the bottom-left corner [4.75, 20.75], so it swings open about
// that point: its top pulls away from the front page's spine, a gap opens
// between the pages, it holds a beat, and it folds back flat against the
// front. A turn only, so no stroke changes weight, and the hinge corner never
// leaves the front page's curl.
//
// Timing: the page is eased open (an in-out, someone opening the paper),
// held, folded back with an in-out that lands a hair closed, and settles
// onto the static frame, so a loop repeats with no seam.
const OPEN: CubicBezier = [0.45, 0, 0.3, 1];
const HOLD: CubicBezier = [0.4, 0, 0.6, 1];
const CLOSE: CubicBezier = [0.5, 0, 0.6, 1];
const SETTLE: CubicBezier = [0.3, 0.7, 0.3, 1];

const motion: IconMotionFile = {
  parts: {
    back: { pivot: [4.75, 20.75] },
  },
  steps: [
    [
      {
        part: "back",
        keyframes: { rotate: [0, -8, -8, 0.75, 0] },
        times: [0, 0.35, 0.55, 0.85, 1],
        ease: [OPEN, HOLD, CLOSE, SETTLE],
        duration: 0.8,
      },
    ],
  ],
  // At 1.25 (a 10° swing) the back page's outer edge (stroke included) is
  // about 0.3 inside the box.
  intensity: { min: 0.5, max: 1.25 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
