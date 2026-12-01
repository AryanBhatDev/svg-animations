import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// user-minus: someone is removed. The minus beside the person is the actor;
// the person (users' front figure) is the stage and holds still. The minus
// slides out to the side, away from the person, as if being taken off the
// list, then slides back, a hair past rest, and settles. A translate only, so
// no stroke changes weight.
//
// Timing: the slide out is an impulse (fast, slowing at its furthest point);
// the return is an in-out and the last leg eases onto the static frame, so a
// loop repeats with no seam.
const OUT: CubicBezier = [0.2, 0.8, 0.35, 1];
const BACK: CubicBezier = [0.45, 0, 0.55, 1];
const SETTLE: CubicBezier = [0.3, 0.7, 0.3, 1];

const motion: IconMotionFile = {
  parts: {
    minus: { pivot: [18.75, 11] },
  },
  steps: [
    [
      {
        part: "minus",
        keyframes: { x: [0, 1, -0.15, 0] },
        times: [0, 0.35, 0.75, 1],
        ease: [OUT, BACK, SETTLE],
        duration: 0.6,
      },
    ],
  ],
  // At 1.5 the bar slides 1.5: its right cap (stroke included) reaches
  // 23.75, still inside the box.
  intensity: { min: 0.5, max: 1.5 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
