import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// trophy: raised in triumph. The trophy (cup, handles, stem and foot, one
// part) is the actor; the winner holding it is implied. It is lifted
// straight up, held aloft while it keeps rising a touch, then set back down,
// touching down a hair low as its weight lands, and settles. A translate
// only, so no stroke changes weight. Told from the hops (map-pin, gift,
// crown) by the slow raise, the held top and the soft set-down: it is
// carried, not thrown.
//
// Timing: the raise gathers and slows into the top (an in-out leaning
// late); the hold is linear; the set-down is an in-out that reaches the
// table with a little speed; the last leg eases onto the static frame, so a
// loop lifts again with no seam.
const RAISE: CubicBezier = [0.4, 0, 0.2, 1];
const HOLD: CubicBezier = [0, 0, 1, 1];
const SET: CubicBezier = [0.5, 0, 0.7, 1];
const SETTLE: CubicBezier = [0.3, 0.6, 0.3, 1];

const motion: IconMotionFile = {
  parts: {
    trophy: { pivot: [12, 20.25] },
  },
  steps: [
    [
      {
        part: "trophy",
        keyframes: { y: [0, -1.75, -1.95, 0.12, 0] },
        times: [0, 0.36, 0.54, 0.86, 1],
        ease: [RAISE, HOLD, SET, SETTLE],
        duration: 0.85,
      },
    ],
  ],
  // At 1.4 the raised rim (stroke included) is about a third of a unit
  // inside the top of the box.
  intensity: { min: 0.5, max: 1.4 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
