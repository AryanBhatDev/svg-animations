import type { CubicBezier } from "@/lib/engine";
import { SWING_EASE } from "@/lib/engine/runtime-constants.generated";
import type { IconMotionFile } from "@/lib/icons/source";

// hash: a tag, set upright. The whole hash is the actor (there is no stage):
// it tips over to the left about the middle of its base, [12, 20.25], as if
// knocked, rocks back past upright by a little, and settles standing. A turn
// only, so no stroke changes weight.
//
// Told apart from italic (its stem alone leans right and the bars follow):
// the whole glyph rocks as one block, the other way, and swings past upright
// before it stands still.
//
// Timing: the tip is an impulse that slows as it leans (an ease-out); the
// swings back are a pendulum's, each smaller than the last, and the last leg
// eases onto the static frame, so a loop repeats with no seam.
const TIP: CubicBezier = [0.2, 0.8, 0.35, 1];

const motion: IconMotionFile = {
  parts: {
    hash: { pivot: [12, 20.25] },
  },
  steps: [
    [
      {
        part: "hash",
        keyframes: { rotate: [0, -9, 3, -1, 0] },
        times: [0, 0.3, 0.6, 0.82, 1],
        ease: [TIP, SWING_EASE, SWING_EASE, SWING_EASE],
        duration: 0.75,
      },
    ],
  ],
  // At 1.5 the hash leans 13.5°: the left end of its upper bar (stroke
  // included) stays inside the box's left edge.
  intensity: { min: 0.5, max: 1.5 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
