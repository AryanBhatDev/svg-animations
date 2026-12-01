import type { CubicBezier } from "@/lib/engine";
import { SWING_EASE } from "@/lib/engine/runtime-constants.generated";
import type { IconMotionFile } from "@/lib/icons/source";

// truck: it pulls up. The truck faces right; its body (cargo box and cab) and
// its wheels are the actors, and the body rides on the wheels' suspension
// (the half-unit gap between them is the springs). It rolls forward 1.25 and
// brakes: as it pulls away the body squats back 1.5°, as it stops the nose
// dips 2.5°, rocks back and settles level on its springs. Then it rolls back
// to its spot, level. The body pitches about the middle of the wheelbase at
// its floor [12, 14.75]; the wheels only roll (a circle's turn is invisible).
// Translates and a small turn, so no stroke changes weight.
//
// Timing: the pull away gathers speed (an ease-in) and the brake is an
// ease-out to the stop; the pitch rocks as springs do (a sine swing), and the
// roll back is an in-out that eases onto the static frame, so a loop pulls up
// again with no seam.
const AWAY: CubicBezier = [0.5, 0, 0.9, 0.6];
const BRAKE: CubicBezier = [0.2, 0.6, 0.35, 1];
const HOLD: CubicBezier = [0.4, 0, 0.6, 1];
const BACK: CubicBezier = [0.45, 0, 0.35, 1];
const times = [0, 0.16, 0.4, 0.52, 0.64, 1];
const ease = [AWAY, BRAKE, SWING_EASE, SWING_EASE, BACK];
const x = [0, 0.3, 1.25, 1.25, 1.25, 0];
const duration = 0.9;

const motion: IconMotionFile = {
  parts: {
    body: { pivot: [12, 14.75] },
    wheels: { pivot: [12, 18.25] },
  },
  steps: [
    [
      { part: "body", keyframes: { x, rotate: [0, -1.5, 2.5, -0.8, 0, 0] }, times, ease, duration },
      { part: "wheels", keyframes: { x }, times, ease: [AWAY, BRAKE, HOLD, HOLD, BACK], duration },
    ],
  ],
  // At 1.5 the cab's nose (stroke included) is about a fifth of a unit inside
  // the box when the truck stops, and the dipped floor clears the wheels.
  intensity: { min: 0.5, max: 1.5 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
