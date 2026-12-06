import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// battery: it is low on charge. The whole battery (body, terminal and its one
// low bar) is the actor; it gives one small wiggle about its body's centre,
// [10.75, 12], the nudge a device gives when it wants charging, and comes to
// rest level. A decaying wobble, not a shake that repeats.
//
// Timing: evenly spaced keys (a wobble keeps its period); a sine ease-out on
// the first, nudged leg and a swing on every later one, ending at rest, so a
// loop repeats with no seam.
const NUDGE: CubicBezier = [0.33, 1, 0.68, 1];
const SWING: CubicBezier = [0.37, 0, 0.63, 1];

const motion: IconMotionFile = {
  parts: {
    battery: { pivot: [10.75, 12] },
  },
  steps: [
    [
      {
        part: "battery",
        keyframes: { rotate: [0, -5, 4, -2, 0.75, 0] },
        times: [0, 0.2, 0.4, 0.6, 0.8, 1],
        ease: [NUDGE, SWING, SWING, SWING, SWING],
        duration: 0.7,
      },
    ],
  ],
  intensity: { min: 0.5, max: 1.5 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
