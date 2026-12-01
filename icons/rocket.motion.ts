import type { CubicBezier } from "@/lib/engine";
import { SWING_EASE } from "@/lib/engine/runtime-constants.generated";
import type { IconMotionFile } from "@/lib/icons/source";

// rocket: it launches. The rocket squats on its fins as the engine lights,
// lifts off along its heading (straight up), and settles back onto the pad.
// The exhaust travels with it and is the thrust: it stretches from the
// nozzle during the climb and falls back to its rest length on landing.
//
// Timing: the squat is a short in-out; the lift-off gathers speed off the
// pad and slows towards the top of the hop; the descent is an in-out that
// eases onto the static frame, so a loop launches again with no seam. The
// exhaust shares the rocket's keys so it never leaves the nozzle.
const LIFT: CubicBezier = [0.6, 0, 0.25, 1];
const times = [0, 0.2, 0.6, 1];
const ease = [SWING_EASE, LIFT, SWING_EASE];

const motion: IconMotionFile = {
  parts: {
    rocket: { pivot: [12, 16] },
    flame: { pivot: [12, 18.5] },
  },
  steps: [
    [
      { part: "rocket", keyframes: { y: [0, 0.5, -1.5, 0] }, times, ease, duration: 0.75 },
      { part: "flame", keyframes: { y: [0, 0.5, -1.5, 0], scaleY: [1, 0.8, 1.6, 1] }, times, ease, duration: 0.75 },
    ],
  ],
  // Past 1.5 the nose's stroke would leave the top of the box.
  intensity: { min: 0.5, max: 1.5 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
