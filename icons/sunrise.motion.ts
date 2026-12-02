import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// sunrise: the sun comes up. The half sun (its arc and four rays, one part)
// is the actor; the horizon and the up arrow are the stage and hold still. The
// sun rises 1.5 straight up, toward the arrow, holds a beat, and sinks back to
// its place above the horizon.
//
// It stays in the box with no clipping: it moves up into the open space under
// the arrow and never reaches it, so nothing crosses the horizon or the arrow.
// A translate only, so no stroke changes weight.
//
// Timing: the sun climbs out of the dawn slowly at first and coasts up (an
// in-out weighted to the climb), holds, then eases back down onto the static
// frame. Told from sunset, which goes down first (a slow, heavy sink toward the
// horizon) and comes back up: here the first move is up, the arrow's way.
const RISE: CubicBezier = [0.5, 0, 0.2, 1];
const HOLD: CubicBezier = [0, 0, 1, 1];
const BACK: CubicBezier = [0.4, 0, 0.3, 1];

const motion: IconMotionFile = {
  parts: {
    sun: { pivot: [12, 18] },
  },
  steps: [
    [
      {
        part: "sun",
        keyframes: { y: [0, -1.5, -1.5, 0] },
        times: [0, 0.45, 0.6, 1],
        ease: [RISE, HOLD, BACK],
        duration: 0.85,
      },
    ],
  ],
  // At 1.5 the sun's top is 0.5 under the arrow's foot.
  intensity: { min: 0.5, max: 1.5 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
