import { SWING_EASE } from "@/lib/engine/runtime-constants.generated";
import type { IconMotionFile } from "@/lib/icons/source";

// search: the glass moves. The whole magnifier (lens and handle) is the actor;
// it lifts a little and scans across, left then right, the way a hand passes
// a magnifying glass over a page, then sets back down where it started.
//
// Timing: a hand sweeping back and forth slows at each end and turns, like a
// pendulum, so every leg is an in-out; the sweep across is the longest leg.
const motion: IconMotionFile = {
  parts: {
    glass: { pivot: [10.75, 10.75] },
  },
  steps: [
    [
      {
        part: "glass",
        keyframes: { x: [0, -1.25, 1.25, 0], y: [0, -0.75, -0.75, 0] },
        times: [0, 0.28, 0.72, 1],
        ease: SWING_EASE,
        duration: 0.8,
      },
    ],
  ],
  // Past 2 the sweep would carry the handle's stroke out of the 24×24 box.
  intensity: { min: 0.5, max: 2 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
