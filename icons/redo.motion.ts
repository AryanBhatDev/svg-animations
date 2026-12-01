import type { CubicBezier } from "@/lib/engine";
import { SWING_EASE } from "@/lib/engine/runtime-constants.generated";
import type { IconMotionFile } from "@/lib/icons/source";

// redo: it steps forward again. The hooked arrow (head, shaft and hook) is the
// actor; there is no stage (undo mirrored). It swings forward along its own
// curve: a turn clockwise about the hook's centre, [9.5, 14], so the head
// swings forward and down the way the arrow travels, then it swings home, a
// hair past, and settles.
//
// Timing: the step forward is an impulse (fast off the mark, slowing at its
// furthest point); the return is a sine in-out and the last leg eases onto
// the static frame, so a loop repeats with no seam.
const STEP: CubicBezier = [0.2, 0.85, 0.3, 1];

const motion: IconMotionFile = {
  parts: {
    arrow: { pivot: [9.5, 14] },
  },
  steps: [
    [
      {
        part: "arrow",
        keyframes: { rotate: [0, 16, -2.5, 0] },
        times: [0, 0.4, 0.78, 1],
        ease: [STEP, SWING_EASE, SWING_EASE],
        duration: 0.7,
      },
    ],
  ],
  // At 2 (32°) the head's tip (stroke included) stays over half a unit
  // inside the box's right side.
  intensity: { min: 0.5, max: 2 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
