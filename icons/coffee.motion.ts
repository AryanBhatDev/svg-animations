import { SWING_EASE } from "@/lib/engine/runtime-constants.generated";
import type { IconMotionFile } from "@/lib/icons/source";

// coffee: it is hot, so the steam wafts. The two wisps (each its own part) are
// the actors; the cup and its handle are the stage and hold still. Each wisp
// sways from its foot above the rim, [x, 8.75], as warm air rising off the
// drink is bent one way and then the other.
//
// The wisps sway together on the same current, the right one a beat behind
// the left, so the pair reads as one drift of steam rather than two
// metronomes. The sway is lazy and even: every leg is a pendulum's in-out,
// and each track swings out, back past rest and home to 0, so a loop wafts on
// with no seam. A rotation only, so no stroke changes weight.
const times = [0, 0.35, 0.7, 1];
const ease = [SWING_EASE, SWING_EASE, SWING_EASE];

const motion: IconMotionFile = {
  parts: {
    "steam-1": { pivot: [8.5, 8.75] },
    "steam-2": { pivot: [12.5, 8.75] },
  },
  steps: [
    [
      { part: "steam-1", keyframes: { rotate: [0, 9, -6, 0] }, times, ease, duration: 0.75 },
      { part: "steam-2", keyframes: { rotate: [0, 9, -6, 0] }, times, ease, duration: 0.75, delay: 0.1 },
    ],
  ],
  // Past 2 (an 18° sway) the steam whips rather than drifts; by 3 a stroke
  // leaves the box.
  intensity: { min: 0.5, max: 2 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
