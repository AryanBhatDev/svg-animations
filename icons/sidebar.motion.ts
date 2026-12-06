import type { CubicBezier } from "@/lib/engine";
import { SWING_EASE } from "@/lib/engine/runtime-constants.generated";
import type { IconMotionFile } from "@/lib/icons/source";

// sidebar: the panel opens. The divider is the actor; the window frame is the
// stage and holds still. The divider slides a unit and a half to the right,
// widening the sidebar, holds a beat, then slides back, a hair past rest, and
// settles. Its ends stay on the frame's straight top and bottom edges the
// whole way, so it never pokes out of the window.
//
// Timing: a drawer opens quick and coasts to a stop (ease-out); the held beat
// lets the wider panel read; the close is an in-out with a small overshoot
// and the last leg eases onto the static frame, so a loop repeats with no
// seam.
const OPEN: CubicBezier = [0.25, 0.8, 0.35, 1];
const CLOSE: CubicBezier = [0.45, 0, 0.3, 1];

const motion: IconMotionFile = {
  parts: {
    divider: { pivot: [9.5, 12] },
  },
  steps: [
    [
      {
        part: "divider",
        keyframes: { x: [0, 1.5, 1.55, -0.15, 0] },
        times: [0, 0.35, 0.5, 0.82, 1],
        ease: [OPEN, SWING_EASE, CLOSE, SWING_EASE],
        duration: 0.8,
      },
    ],
  ],
  // At 2 the divider reaches x 12.6, inside the frame's straight edges (the
  // corners' curves start at 17.75), and its overshoot stops at 9.2, well
  // clear of the left curve (6.25).
  intensity: { min: 0.5, max: 2 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
