import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// sticky-note: it sticks. The note (outline and folded corner, one part) is
// the actor; the surface it is stuck to is the unseen stage. The note stays
// stuck by its top-left corner (the pivot, [3.75, 3.75]) while a finger
// peels it up by its folded corner: the note turns a little about the stuck
// corner and grows a hair as it comes off the surface towards the viewer. It
// hangs there a beat, then is pressed flat: it swings back down, squashes a
// little smaller as the thumb presses it on, springs a hair past and settles
// stuck. A uniform scale (at most 4% either way) plus a small turn, so
// strokes keep their weight to within a few percent.
//
// Told apart from file (its dog-ear lifts and lays back down): the whole note
// comes away about the corner that is still stuck, and is pressed back on.
//
// Timing: an in-out peel, a short hold, an ease-in press into the surface
// (the impact), a spring back and an ease-out onto the static frame, so a
// loop repeats with no seam.
const PEEL: CubicBezier = [0.45, 0, 0.3, 1];
const PRESS: CubicBezier = [0.55, 0, 0.85, 0.6];
const SPRING: CubicBezier = [0.2, 0.7, 0.4, 1];
const SETTLE: CubicBezier = [0.3, 0.7, 0.3, 1];

const motion: IconMotionFile = {
  parts: {
    note: { pivot: [3.75, 3.75] },
  },
  steps: [
    [
      {
        part: "note",
        keyframes: { rotate: [0, -6, -6, 0, 0, 0], scale: [1, 1.03, 1.03, 0.97, 1.008, 1] },
        times: [0, 0.34, 0.48, 0.66, 0.84, 1],
        ease: [PEEL, PEEL, PRESS, SPRING, SETTLE],
        duration: 0.85,
      },
    ],
  ],
  intensity: { min: 0.5, max: 1.25 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
