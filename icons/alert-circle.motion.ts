import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// alert-circle: look here, now. The exclamation mark (stem and dot, one part)
// is the actor: it jolts up a unit and a quarter, as if standing to attention,
// drops back a quarter unit past its place and settles. The ring is the stage
// and holds still (it is not a part).
//
// Timing: the jolt is an impulse (fast out, slowing at the top); the drop
// accelerates (an ease-in) into the small dip; the last leg eases out onto
// the static frame, so a loop repeats with no seam.
const JOLT: CubicBezier = [0.16, 1, 0.3, 1];
const DROP: CubicBezier = [0.55, 0, 0.85, 0.45];
const SETTLE: CubicBezier = [0.3, 0.7, 0.3, 1];

const motion: IconMotionFile = {
  parts: {
    mark: { pivot: [12, 16] },
  },
  steps: [
    [
      {
        part: "mark",
        keyframes: { y: [0, -1.25, 0.25, 0] },
        times: [0, 0.3, 0.65, 1],
        ease: [JOLT, DROP, SETTLE],
        duration: 0.6,
      },
    ],
  ],
  // At 1.5 the stem's cap rises to within a unit of the ring's inner edge.
  intensity: { min: 0.5, max: 1.5 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
