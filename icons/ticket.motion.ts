import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// ticket: the stub is torn off. The ticket's main body and the perforation
// dashes are the stage and hold still; the stub (the outline right of the
// perforation, open on its torn side, one part) is the actor. The tear runs
// down the dotted line: the stub first tips away about the perforation's foot
// [15, 18.25], so a wedge opens from the top, then the foot lets go and the
// whole stub comes away to the right, a little lower, held apart a beat. Then
// it is put back along the dotted line, ending on the static art.
//
// Turns and moves only, so no stroke changes weight. The stub's open ends
// meet the body's at x 15 again only at rest, where they overlap exactly.
//
// Timing: the tear gathers and gives (an in-out), the pull away is an impulse
// (a steep ease-out), a hold, and the return eases onto the static frame
// with no overshoot (the stub never pushes into the body), so a loop repeats
// with no seam.
const TEAR: CubicBezier = [0.5, 0, 0.6, 1];
const PULL: CubicBezier = [0.16, 1, 0.3, 1];
const HOLD: CubicBezier = [0, 0, 1, 1];
const BACK: CubicBezier = [0.45, 0, 0.25, 1];

const motion: IconMotionFile = {
  parts: {
    stub: { pivot: [15, 18.25] },
  },
  steps: [
    [
      {
        part: "stub",
        keyframes: { rotate: [0, 3, 2, 2, 0], x: [0, 0, 1.25, 1.25, 0], y: [0, 0, 0.25, 0.25, 0] },
        times: [0, 0.25, 0.45, 0.62, 1],
        ease: [TEAR, PULL, HOLD, BACK],
        duration: 0.9,
      },
    ],
  ],
  // At 1.25 the stub's top right corner (stroke included) stays 0.4 inside
  // the right edge when it is pulled furthest.
  intensity: { min: 0.5, max: 1.25 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
