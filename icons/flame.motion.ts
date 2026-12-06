import type { IconMotionFile } from "@/lib/icons/source";
import { SWING_EASE } from "@/lib/engine/runtime-constants.generated";

// flame: it flickers. The flame is the actor in two parts: the outer flame
// sways from side to side about its base [12, 20.75] (where it burns from)
// and reaches a little taller and back, and the inner tongue licks up and
// sways against it, out of step, as a flame's core does. The stretch is a
// small scale along the height only (at most 5% at default), so the outline
// keeps its weight; the tongue rises by translating, not by stretching.
// Told from rocket's exhaust (long thrust flames that burn and die) by the
// sway: a flame standing in still air.
//
// Timing: evenly spaced keys, every leg a pendulum's sine in-out, and both
// parts return to rest on the last key, so a loop flickers on with no seam.
const times = [0, 0.25, 0.5, 0.75, 1];
const ease = SWING_EASE;
const duration = 0.9;

const motion: IconMotionFile = {
  parts: {
    outer: { pivot: [12, 20.75] },
    inner: { pivot: [12, 18.25] },
  },
  steps: [
    [
      {
        part: "outer",
        keyframes: { rotate: [0, 3, -2.5, 1.5, 0], scaleY: [1, 1.05, 0.98, 1.03, 1] },
        times,
        ease,
        duration,
      },
      {
        part: "inner",
        keyframes: { rotate: [0, -6, 5, -3, 0], y: [0, -0.6, 0.1, -0.4, 0], scaleY: [1, 1.06, 0.97, 1.04, 1] },
        times,
        ease,
        duration,
      },
    ],
  ],
  // At 1.5 the tongue still clears the notch between the two tips, and the
  // outer flame stays well inside the box.
  intensity: { min: 0.5, max: 1.5 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
