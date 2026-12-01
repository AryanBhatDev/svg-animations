import type { CubicBezier } from "@/lib/engine";
import { SWING_EASE } from "@/lib/engine/runtime-constants.generated";
import type { IconMotionFile } from "@/lib/icons/source";

// credit-card: it is swiped. The card (outline, magnetic stripe and number
// line, one part) is the actor; the reader it runs through is implied, as the
// map is under map-pin. It draws back a touch, swipes 2 to the right along its
// own length (a card is swiped edgewise, level, never tilted), and slides back
// to where it was, passing a hair beyond rest before it settles. A translate
// only, so no stroke changes weight.
//
// Timing: the draw-back is a short in-out; the swipe is one quick confident
// stroke that slows at its end (an ease-out); the return is an in-out back
// past rest and the last leg eases onto the static frame, so a loop swipes
// again with no seam.
const BACK: CubicBezier = [0.4, 0, 0.6, 1];
const SWIPE: CubicBezier = [0.3, 0.7, 0.3, 1];
const RETURN: CubicBezier = [0.45, 0, 0.35, 1];

const motion: IconMotionFile = {
  parts: {
    card: { pivot: [12, 12] },
  },
  steps: [
    [
      {
        part: "card",
        keyframes: { x: [0, -0.4, 2, -0.15, 0] },
        times: [0, 0.16, 0.48, 0.84, 1],
        ease: [BACK, SWIPE, RETURN, SWING_EASE],
        duration: 0.75,
      },
    ],
  ],
  // At 1.4 the swiped card's right edge (stroke included) is a fifth of a
  // unit inside the box.
  intensity: { min: 0.5, max: 1.4 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
