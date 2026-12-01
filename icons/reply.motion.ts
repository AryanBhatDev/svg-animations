import type { CubicBezier } from "@/lib/engine";
import { SWING_EASE } from "@/lib/engine/runtime-constants.generated";
import type { IconMotionFile } from "@/lib/icons/source";

// reply: it answers back. The arrow (head, shaft and the curve it comes up
// from, one part) is the actor; there is no stage. As undo's arrow does, it
// swings back along its own curve: a turn counter-clockwise about the
// curve's centre, [15, 15], so the head swings back and down the way the
// arrow travels, then it swings home, a hair past, and settles.
//
// Timing: the swing back is an impulse (fast off the mark, slowing at its
// furthest point); the return is a sine in-out and the last leg eases onto
// the static frame, so a loop repeats with no seam.
const STEP: CubicBezier = [0.2, 0.85, 0.3, 1];

const motion: IconMotionFile = {
  parts: {
    arrow: { pivot: [15, 15] },
  },
  steps: [
    [
      {
        part: "arrow",
        keyframes: { rotate: [0, -16, 2.5, 0] },
        times: [0, 0.4, 0.78, 1],
        ease: [STEP, SWING_EASE, SWING_EASE],
        duration: 0.7,
      },
    ],
  ],
  // At 2 (32°) the head's tip (stroke included) stays over 2 units inside
  // the box's left side and the curve's foot over 2.5 inside the right.
  intensity: { min: 0.5, max: 2 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
