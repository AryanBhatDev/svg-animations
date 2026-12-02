import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// sunset: the sun goes down. The half sun (its arc and four rays, one part) is
// the actor; the horizon and the down arrow are the stage and hold still. The
// sun sinks 1.5 straight down toward the horizon, the arrow's way, rests there
// a beat, and rises back to its place.
//
// It stays in the box with no clipping: it sinks into the gap above the
// horizon and stops short of it, so nothing crosses the line. A translate
// only, so no stroke changes weight.
//
// Timing: a setting sun sinks heavily, slow to start and gathering into the
// horizon (an in-out weighted to the end), rests, then lifts back gently onto
// the static frame. Told from sunrise, which goes up first.
const SINK: CubicBezier = [0.6, 0, 0.4, 1];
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
        keyframes: { y: [0, 1.5, 1.5, 0] },
        times: [0, 0.5, 0.62, 1],
        ease: [SINK, HOLD, BACK],
        duration: 0.9,
      },
    ],
  ],
  // At 1.25 the level rays and the arc's feet stop 0.6 above the horizon.
  intensity: { min: 0.5, max: 1.25 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
