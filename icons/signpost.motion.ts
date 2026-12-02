import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";
import { SWING_EASE } from "@/lib/engine/runtime-constants.generated";

// signpost: its boards swing on the post. The post is the stage and holds
// still; the two boards (one part each) are the actors, each hung on the post
// at its own middle, so where a board's edges cross the post they stay on it
// while the board turns. A gust catches them: both swing the same way (their
// ends never close on each other), the lower board a beat later and a little
// less, and they rock to rest in a decaying swing. Rotation only, so no stroke
// changes weight.
//
// Timing: evenly spaced keys (a swing keeps its period), a sine ease-out on
// the caught first leg and a pendulum swing on every later one, ending at
// rest, so a loop swings again with no seam.
const CAUGHT: CubicBezier = [0.33, 1, 0.68, 1];
const times = [0, 0.2, 0.4, 0.6, 0.8, 1];
const ease = [CAUGHT, SWING_EASE, SWING_EASE, SWING_EASE, SWING_EASE];

const motion: IconMotionFile = {
  parts: {
    "board-top": { pivot: [12, 6.75] },
    "board-bottom": { pivot: [12, 13.5] },
  },
  steps: [
    [
      { part: "board-top", keyframes: { rotate: [0, 8, -5, 2.5, -1, 0] }, times, ease, duration: 0.75 },
      { part: "board-bottom", keyframes: { rotate: [0, 6, -4, 2, -0.75, 0] }, times, ease, duration: 0.75, delay: 0.08 },
    ],
  ],
  // At 1.5 the top board's tip (stroke included) stays inside the box and the
  // boards, swinging the same way, stay apart.
  intensity: { min: 0.5, max: 1.5 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
