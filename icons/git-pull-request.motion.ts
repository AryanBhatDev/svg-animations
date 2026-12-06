import type { CubicBezier } from "@/lib/engine";
import { SWING_EASE } from "@/lib/engine/runtime-constants.generated";
import type { IconMotionFile } from "@/lib/icons/source";

// git-pull-request: changes are proposed to the target branch. The arrow (its
// head and the end of its line) is the actor; the source branch's node and
// line, and the target branch, are the stage and hold still. The arrow
// travels along its line toward the target branch's node, stops just short
// of touching it, holds a beat, then comes back, carrying a hair past rest
// before it settles.
//
// The arrow's stem overlaps the static line's straight run by 1.5 at rest,
// so as it travels the line stays one unbroken stroke (the overlap is
// collinear and invisible). It only travels, so its stroke keeps its weight.
//
// Timing: the travel is an impulse, fast off the mark and braking as it
// nears the node; the hold is the reach; the return is an in-out and the last
// leg eases onto the static frame, so a loop repeats with no seam.
const DART: CubicBezier = [0.2, 0.9, 0.3, 1];
const BACK: CubicBezier = [0.45, 0, 0.35, 1];

const motion: IconMotionFile = {
  parts: {
    arrow: { pivot: [13.25, 6] },
  },
  steps: [
    [
      {
        part: "arrow",
        keyframes: { x: [0, -0.7, -0.7, 0.1, 0] },
        times: [0, 0.32, 0.45, 0.82, 1],
        ease: [DART, SWING_EASE, BACK, SWING_EASE],
        duration: 0.7,
      },
    ],
  ],
  // At 1.4 the head's point (stroke included) stops a fiftieth of a unit
  // short of the node's ring, and the stem still overlaps the line.
  intensity: { min: 0.5, max: 1.4 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
