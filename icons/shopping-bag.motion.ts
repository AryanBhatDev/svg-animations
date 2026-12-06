import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// shopping-bag: it is picked up by its handles. The handle and the bag are
// the actors, in that order: the handle is pulled up first and draws taut
// (half a unit; its legs run down inside the bag, so they slide in the bag's
// mouth and never come out of it), then the bag follows it up. It is set back
// down: the bag lands first, and only then does the handle go slack and drop
// back. Translates only, so no stroke changes weight.
//
// Timing: the pull is an in-out; the lift coasts to a stop at the top (an
// ease-out); the hold is a short beat; the bag is lowered with an in-out that
// eases onto its rest so it lands soft; the handle's slack drop eases out onto
// the static frame, so a loop picks it up again with no seam.
const PULL: CubicBezier = [0.4, 0, 0.6, 1];
const LIFT: CubicBezier = [0.2, 0.8, 0.35, 1];
const HOLD: CubicBezier = [0.4, 0, 0.6, 1];
const LOWER: CubicBezier = [0.45, 0, 0.3, 1];
const SLACK: CubicBezier = [0.3, 0.7, 0.4, 1];
const times = [0, 0.18, 0.44, 0.58, 0.84, 1];
const ease = [PULL, LIFT, HOLD, LOWER, SLACK];

const motion: IconMotionFile = {
  parts: {
    handle: { pivot: [12, 7] },
    bag: { pivot: [12, 20.25] },
  },
  steps: [
    [
      { part: "handle", keyframes: { y: [0, -0.5, -1.75, -1.7, -0.5, 0] }, times, ease, duration: 0.8 },
      { part: "bag", keyframes: { y: [0, 0, -1.25, -1.2, 0, 0] }, times, ease, duration: 0.8 },
    ],
  ],
  // At 1.5 the lifted handle's crown (stroke included) is half a unit inside
  // the top of the box.
  intensity: { min: 0.5, max: 1.5 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
