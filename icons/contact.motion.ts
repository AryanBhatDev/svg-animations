import type { CubicBezier } from "@/lib/engine";
import { SWING_EASE } from "@/lib/engine/runtime-constants.generated";
import type { IconMotionFile } from "@/lib/icons/source";

// contact: the address book is opened. The rings on the left are the
// binding and hold still; the cover (its outline and the person on it, one
// part) is the actor. It tips open about the spine's middle ring [6.25, 12],
// its free edge lifting as a cover does when a thumb catches it, then falls
// shut a little past closed and settles. An in-plane turn stands in for the
// cover opening towards you: a true open would squash the cover along x and
// thin its strokes. A turn only, so no stroke changes weight.
//
// Told apart from book-open (a page turns over the spine) and user (the head
// nods): the whole cover moves, hinged on its rings.
//
// Timing: an ease-out lift, a quicker fall shut (gravity, an in-out) a hair
// past closed and a sine settle onto the static frame, 0.75 s, so a loop
// repeats with no seam.
const LIFT: CubicBezier = [0.25, 0.7, 0.35, 1];
const FALL: CubicBezier = [0.5, 0, 0.6, 1];

const motion: IconMotionFile = {
  parts: {
    cover: { pivot: [6.25, 12] },
  },
  steps: [
    [
      {
        part: "cover",
        keyframes: { rotate: [0, -6, 1.2, -0.3, 0] },
        times: [0, 0.4, 0.7, 0.86, 1],
        ease: [LIFT, FALL, SWING_EASE, SWING_EASE],
        duration: 0.75,
      },
    ],
  ],
  // At 1.25 the cover tips 7.5°: its top-right corner (stroke included) is a
  // third of a unit inside the top edge.
  intensity: { min: 0.5, max: 1.25 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
