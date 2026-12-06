import type { CubicBezier } from "@/lib/engine";
import { SWING_EASE } from "@/lib/engine/runtime-constants.generated";
import type { IconMotionFile } from "@/lib/icons/source";

// chevrons-up-down: a list about to open. The two chevrons are the actors;
// there is no stage. They part, each a unit away from the other the way it
// points (the top one up, the bottom one down), as a select's list opens
// both ways, then close back in, a hair past rest, and settle.
//
// Timing: the parting is an impulse (fast, slowing as it opens); the close
// is a sine in-out with a small overshoot and the last leg eases onto the
// static frame, so a loop repeats with no seam. Both chevrons share the keys.
const OPEN: CubicBezier = [0.2, 0.85, 0.3, 1];

const part = (dir: 1 | -1) => ({
  keyframes: { y: [0, dir, -0.15 * dir, 0] },
  times: [0, 0.4, 0.78, 1],
  ease: [OPEN, SWING_EASE, SWING_EASE],
  duration: 0.65,
});

const motion: IconMotionFile = {
  parts: {
    up: { pivot: [12, 6.75] },
    down: { pivot: [12, 17.25] },
  },
  steps: [
    [
      { part: "up", ...part(-1) },
      { part: "down", ...part(1) },
    ],
  ],
  // At 2 the tips' strokes stop two units inside the box; past that the
  // parting stops reading as a small open and starts to look like a jump.
  intensity: { min: 0.5, max: 2 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
