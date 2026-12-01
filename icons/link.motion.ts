import type { CubicBezier } from "@/lib/engine";
import { SWING_EASE } from "@/lib/engine/runtime-constants.generated";
import type { IconMotionFile } from "@/lib/icons/source";

// link: the links connect. The two links are the actors; the bar between them
// is the stage and holds still. They pull a unit apart, each its own way, and
// snap back together, carrying a fifth of a unit past rest onto the bar (the
// click) before settling.
//
// Timing: the pull is an in-out; the snap back accelerates into the contact
// (an ease-in); the settle coasts out onto the static frame, so a loop
// repeats with no seam.
const SNAP_IN: CubicBezier = [0.55, 0, 0.85, 0.4];
const SETTLE: CubicBezier = [0.22, 1, 0.36, 1];
const pull = (sign: 1 | -1) => ({
  keyframes: { x: [0, sign, -0.2 * sign, 0] },
  times: [0, 0.4, 0.65, 1],
  ease: [SWING_EASE, SNAP_IN, SETTLE],
  duration: 0.6,
});

const motion: IconMotionFile = {
  parts: {
    left: { pivot: [7.25, 12] },
    right: { pivot: [16.75, 12] },
  },
  steps: [[{ part: "left", ...pull(-1) }, { part: "right", ...pull(1) }]],
  // Past 1.5 the bar's ends come loose of the links at the furthest pull.
  intensity: { min: 0.5, max: 1.5 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
