import { SWING_EASE } from "@/lib/engine/runtime-constants.generated";
import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// alert-triangle: a warning sign that jolts to get attention. The whole sign
// (triangle, stem and dot) is the actor: it shakes side to side, a sharp kick
// to the left, then back and forth with each swing smaller, and settles on
// its place. There is no stage; the sign moves as one piece, so the
// exclamation mark never slides inside the triangle.
//
// Timing: the first kick is an impulse (fast out, slowing at the far side);
// the later swings keep an even period with the swing ease, and the last leg
// eases onto rest, so a loop repeats with no seam.
const KICK: CubicBezier = [0.2, 0.9, 0.35, 1];

const motion: IconMotionFile = {
  parts: {
    triangle: { pivot: [12, 19.75] },
  },
  steps: [
    [
      {
        part: "triangle",
        keyframes: { x: [0, -1, 1, -0.6, 0.3, 0] },
        times: [0, 0.16, 0.36, 0.56, 0.76, 1],
        ease: [KICK, SWING_EASE, SWING_EASE, SWING_EASE, SWING_EASE],
        duration: 0.55,
      },
    ],
  ],
  // At 2 the base corners (stroke included) reach within a quarter unit of
  // the box's sides.
  intensity: { min: 0.5, max: 2 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
