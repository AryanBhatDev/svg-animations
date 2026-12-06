import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// map: the folded panels unfold a little and fold back. The middle panel and
// both folds are the stage and hold still; the two outer panels are the
// actors, each sliding out along its own slanted top and bottom edges, so
// the panel opens wider from its fold.
//
// Each slanted edge is two overlapping lines on the same centre line: one
// held at the fold, one carried by the outer panel (with its upright edge, as
// one stroke, so the outer corners stay joined), each three quarters of the
// edge long. At rest they lie on top of each other and read as one line; as
// the panel slides out, the carried line slides along the held one, so the
// edge lengthens without stretching or thickening, and no end ever passes
// the fold or the outer corner (the overlap covers the gap for 3 units out
// and 1.5 back, past any allowed easing's overshoot).
//
// Timing: both panels open together (an in-out), hold open for a beat, fold
// back a hair past flat with the folds and settle onto the static frame, so
// a loop unfolds again with no seam.
const OPEN: CubicBezier = [0.45, 0, 0.3, 1];
const HOLD: CubicBezier = [0.45, 0, 0.55, 1];
const CLOSE: CubicBezier = [0.5, 0, 0.6, 1];
const SETTLE: CubicBezier = [0.3, 0.6, 0.35, 1];
const times = [0, 0.36, 0.5, 0.84, 1];
const ease = [OPEN, HOLD, CLOSE, SETTLE];
const LEN = Math.hypot(4.3, 1.7);
const UX = 4.3 / LEN;
const UY = 1.7 / LEN;
const travel = [0, 0.9, 0.9, -0.09, 0];
// The left panel slides out left and down its edges, the right one right and up.
const slide = (sign: 1 | -1) => ({
  keyframes: { x: travel.map((t) => sign * t * UX), y: travel.map((t) => -sign * t * UY) },
  times,
  ease,
  duration: 0.85,
});

const motion: IconMotionFile = {
  parts: {
    left: { pivot: [3.25, 13.125] },
    right: { pivot: [20.75, 10.875] },
  },
  steps: [
    [
      { part: "left", ...slide(-1) },
      { part: "right", ...slide(1) },
    ],
  ],
  // At 1.6 each outer edge slides out about 1.35 and its stroke is still
  // inside the box.
  intensity: { min: 0.5, max: 1.6 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
