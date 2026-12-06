import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// accessibility: the figure opens its arms. The universal access figure (head,
// body, legs) is the stage and holds still; the two arms are the actors, each
// hinged at the shoulder [12, 9.25] where they meet the body. They lift
// outward together into a wider, welcoming stance, hold it a beat, and lower
// back with a small give below rest before settling, as arms do when they
// drop. Rotation only, so the strokes keep their weight and the shoulder
// join stays closed.
//
// Told apart from user/users (the head nods) and hand (fingers wave): only
// the arms move, mirrored, like a gesture of welcome.
//
// Timing: a quick lift that brakes at the top (an ease-out), a held pose, an
// in-out lower that dips a little past rest, and an ease-out settle onto the
// static frame, so a loop repeats with no seam.
const LIFT: CubicBezier = [0.16, 1, 0.3, 1];
const HOLD: CubicBezier = [0, 0, 1, 1];
const LOWER: CubicBezier = [0.45, 0, 0.55, 1];
const SETTLE: CubicBezier = [0.2, 0, 0.3, 1];
const times = [0, 0.35, 0.55, 0.85, 1];
const ease = [LIFT, HOLD, LOWER, SETTLE];
const lift = [0, 14, 14, -1.5, 0];

const motion: IconMotionFile = {
  parts: {
    "arm-left": { pivot: [12, 9.25] },
    "arm-right": { pivot: [12, 9.25] },
  },
  steps: [
    [
      { part: "arm-left", keyframes: { rotate: lift }, times, ease, duration: 0.8 },
      { part: "arm-right", keyframes: { rotate: lift.map((a) => -a || 0) }, times, ease, duration: 0.8 },
    ],
  ],
  // At 1.75 the arms rise 24.5°: the hands stay clear of the head and well
  // inside the box.
  intensity: { min: 0.5, max: 1.75 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
