import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// laptop: its lid is pushed back on the hinge. Seen from the front, a lid
// tilting back gets shorter (foreshortened), so the lid's top (its top edge,
// rounded corners and the upper half of its sides, one part) is the actor and
// drops toward the hinge; the lower halves of the sides and the deck are the
// stage and hold still. Scaling the lid would thin its top edge, so the sides
// are split instead: the two halves are collinear and overlap by 2 units at
// rest, and the top piece slides down along them (same-colour overlap is
// invisible). The lid tilts back, holds a beat, comes back up a hair past
// upright and settles. A translate only, so no stroke changes weight.
//
// Timing: an in-out tilt, a short hold, an in-out return and a settle onto the
// static frame, so a loop repeats with no seam.
const TILT: CubicBezier = [0.45, 0, 0.25, 1];
const SETTLE: CubicBezier = [0.3, 0.7, 0.3, 1];

const motion: IconMotionFile = {
  parts: {
    lid: { pivot: [12, 15.5] },
  },
  steps: [
    [
      {
        part: "lid",
        keyframes: { y: [0, 1.25, 1.25, -0.12, 0] },
        times: [0, 0.36, 0.5, 0.84, 1],
        ease: [TILT, TILT, TILT, SETTLE],
        duration: 0.8,
      },
    ],
  ],
  // At 1.5 the lid drops 1.9: the upper sides' straight runs still start above
  // the lower halves' ends (y 9), so the column of each side stays unbroken.
  intensity: { min: 0.5, max: 1.5 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
