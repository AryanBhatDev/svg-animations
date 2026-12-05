import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// car: it drives forward and backs into its spot. The car faces right, seen
// side-on; the whole car (body and both wheels, one part) is the actor and
// the road is implied under the wheels. It pulls forward 1.5 the way it
// faces, stops for a beat, and reverses back onto its spot. A straight move
// along the road: no bump, no pitch, and a translate only, so no stroke
// changes weight.
//
// Told from truck (it brakes with a squat and a dip) and shopping-cart (it is
// pushed and rolls back): the car drives itself, out and back, level.
//
// Timing: it pulls away gently and brakes to a stop (an in-out), holds a
// beat, then reverses at the same easy pace and parks on the static frame,
// so a loop drives out again with no seam. 0.9 s.
const PULL: CubicBezier = [0.45, 0, 0.3, 1];
const HOLD: CubicBezier = [0.45, 0, 0.55, 1];
const REVERSE: CubicBezier = [0.45, 0, 0.35, 1];

const motion: IconMotionFile = {
  parts: {
    car: { pivot: [12, 16.75] },
  },
  steps: [
    [
      {
        part: "car",
        keyframes: { x: [0, 1.5, 1.5, 0] },
        times: [0, 0.42, 0.55, 1],
        ease: [PULL, HOLD, REVERSE],
        duration: 0.9,
      },
    ],
  ],
  // At 1.5 it drives 2.25: the front bumper (stroke included) stops
  // .25 inside the right edge.
  intensity: { min: 0.5, max: 1.5 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
