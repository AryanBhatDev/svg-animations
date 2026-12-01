import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// headphones: they play music. The whole set (band and both cups) is the
// actor; it bobs gently on the beat: a nod down as the beat lands, a lift a
// little past rest and a settle, as a listener's head nods along. Pure
// translation, so no stroke changes weight.
//
// Timing: the beat lands as an ease-in drop, the lift is an impulse back up
// and the last leg settles onto the static frame, so a loop repeats with no
// seam (each cycle is one beat).
const DROP: CubicBezier = [0.5, 0, 0.75, 1];
const LIFT: CubicBezier = [0.16, 1, 0.3, 1];
const SETTLE: CubicBezier = [0.3, 0.7, 0.3, 1];

const motion: IconMotionFile = {
  parts: {
    headphones: { pivot: [12, 12.5] },
  },
  steps: [
    [
      {
        part: "headphones",
        keyframes: { y: [0, 0.9, -0.25, 0] },
        times: [0, 0.3, 0.66, 1],
        ease: [DROP, LIFT, SETTLE],
        duration: 0.6,
      },
    ],
  ],
  intensity: { min: 0.5, max: 2 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
