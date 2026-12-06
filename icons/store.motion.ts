import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// store: the door opens. The shop (walls, awning) and the doorway's frame are
// the stage and hold still; the actor is the door leaf, seen front on: its
// free edge and its round handle (one part). At rest the edge lies exactly on
// the frame's right post (same-colour overlap is invisible). The door swings
// in on its hinge, the left post: seen from the street the leaf narrows
// towards the hinge, so its free edge slides 3 units left with the handle on
// it. It stands open a beat, swings shut and latches, landing on the post.
//
// Joins: the edge's top cap hides under the frame's top rail at every
// position (and under its rounded corner at rest); its foot hides under the
// floor line. A translate only, so no stroke changes weight; the handle never
// meets the hinge post.
//
// Timing: an in-out swing open (the door is pushed, then slows on its
// hinge), a hold, a quicker swing shut that eases into the latch, so the
// cycle ends on the static frame and a loop repeats with no seam.
const OPEN: CubicBezier = [0.45, 0, 0.3, 1];
const SHUT: CubicBezier = [0.5, 0, 0.25, 1];

const motion: IconMotionFile = {
  parts: {
    door: { pivot: [8.25, 17.25] },
  },
  steps: [
    [
      {
        part: "door",
        keyframes: { x: [0, -3, -3, 0] },
        times: [0, 0.42, 0.6, 1],
        ease: [OPEN, OPEN, SHUT],
        duration: 0.9,
      },
    ],
  ],
  // At 1.25 the edge stands 3.75 in from the post and the handle still clears
  // the hinge post by a quarter unit.
  intensity: { min: 0.5, max: 1.25 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
