import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// redo: it takes the step forward again. The hooked arrow (head, shaft and
// hook, one part) is the actor; there is no stage. It steps the way its head
// points: a small draw back, a step forward to the right, a beat where it
// stands, then it walks back to its place. A straight move, no turn, so it
// never reads as a refresh or repeat going round, and the whole arrow moves,
// not just its head (reply's reach).
//
// Timing: an in-out draw back, an impulse step (fast off the mark, slowing
// into place), a short hold, an in-out walk back and an ease-out onto the
// static frame, so a loop repeats with no seam. A translate only, so no
// stroke changes weight.
const WIND: CubicBezier = [0.45, 0, 0.55, 1];
const STEP: CubicBezier = [0.16, 1, 0.3, 1];
const BACK: CubicBezier = [0.45, 0, 0.35, 1];
const SETTLE: CubicBezier = [0.3, 0.7, 0.3, 1];

const motion: IconMotionFile = {
  parts: {
    arrow: { pivot: [12, 12] },
  },
  steps: [
    [
      {
        part: "arrow",
        keyframes: { x: [0, -0.35, 1.5, 1.5, -0.12, 0] },
        times: [0, 0.18, 0.46, 0.58, 0.88, 1],
        ease: [WIND, STEP, WIND, BACK, SETTLE],
        duration: 0.75,
      },
    ],
  ],
  // At 2 the head's tip (stroke included) is three quarters of a unit inside
  // the box's right side.
  intensity: { min: 0.5, max: 2 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
