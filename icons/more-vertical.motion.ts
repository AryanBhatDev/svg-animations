import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// more-vertical: there is more in here. The top and bottom dots are the
// actors: they spread apart along the column, a unit each way, as if the menu
// were about to open, then close back past their places by a sixth and
// settle. The middle dot is the stage and holds still (it is not a part), so
// the column opens about its centre.
//
// Timing: the spread leaves fast and slows at the far point (an ease-out);
// the close is an in-out that passes rest; the last leg eases out onto the
// static frame, so a loop repeats with no seam.
const OPEN: CubicBezier = [0.2, 0.8, 0.35, 1];
const CLOSE: CubicBezier = [0.5, 0, 0.5, 1];
const SETTLE: CubicBezier = [0.3, 0.7, 0.3, 1];
const times = [0, 0.38, 0.75, 1];
const ease = [OPEN, CLOSE, SETTLE];

const motion: IconMotionFile = {
  parts: {
    top: { pivot: [12, 5.5] },
    bottom: { pivot: [12, 18.5] },
  },
  steps: [
    [
      { part: "top", keyframes: { y: [0, -1, 0.15, 0] }, times, ease, duration: 0.65 },
      { part: "bottom", keyframes: { y: [0, 1, -0.15, 0] }, times, ease, duration: 0.65 },
    ],
  ],
  // At 2 the outer dots (stroke included) stop two units inside the box.
  intensity: { min: 0.5, max: 2 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
