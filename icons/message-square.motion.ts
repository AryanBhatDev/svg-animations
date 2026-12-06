import type { CubicBezier } from "@/lib/engine";
import { SWING_EASE } from "@/lib/engine/runtime-constants.generated";
import type { IconMotionFile } from "@/lib/icons/source";

// message-square: a message arrives. The square bubble (with its tail) is the
// actor, the whole icon. As message-circle's bubble does, it gathers a touch
// towards its tail, pops out a little bigger, as a new bubble lands in a chat,
// and settles back to its size. The pivot is the tail's tip, [3.75, 20.25]: a
// speech bubble grows out of the one who speaks.
//
// The scale is kept small (5% in, 6% out at intensity 1) because scaling a
// stroked part scales its stroke too; at that size the growth reads (the far
// corner moves about a unit) while the line weight barely changes.
//
// Timing: a short in-out gather (anticipation), an impulse pop, a pendulum
// swing back through rest, and the last leg eases onto the static frame, so
// a loop repeats with no seam.
const GATHER: CubicBezier = [0.4, 0, 0.6, 1];
const POP: CubicBezier = [0.16, 1, 0.3, 1];
const SETTLE: CubicBezier = [0.3, 0.7, 0.3, 1];

const motion: IconMotionFile = {
  parts: {
    bubble: { pivot: [3.75, 20.25] },
  },
  steps: [
    [
      {
        part: "bubble",
        keyframes: { scale: [1, 0.95, 1.06, 0.99, 1] },
        times: [0, 0.22, 0.52, 0.8, 1],
        ease: [GATHER, POP, SWING_EASE, SETTLE],
        duration: 0.65,
      },
    ],
  ],
  // At 1.5 (9% out) the bubble's top-right corner (stroke included) stays
  // over a unit inside the box and its stroke strays at most ~9% from its
  // weight.
  intensity: { min: 0.5, max: 1.5 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
