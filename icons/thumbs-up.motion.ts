import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// thumbs-up: approved. The hand and its cuff (one part) are the actor: the
// fist pumps up with a small twist back about the wrist's foot [5.5, 19.75],
// the way a thumbs-up is pushed out, dips a touch below rest with a small
// counter-twist, and settles. Lift and twist share one set of keys, so they
// read as one pump, not two moves. Translate and turn only, so no stroke
// changes weight.
//
// Timing: the pump leaves fast and slows at its peak; the dip is an in-out;
// the settle eases out onto the static frame, so a loop repeats with no seam.
const PUMP: CubicBezier = [0.2, 0.9, 0.35, 1];
const GIVE: CubicBezier = [0.45, 0, 0.55, 1];
const SETTLE: CubicBezier = [0.3, 0.6, 0.3, 1];

const motion: IconMotionFile = {
  parts: {
    hand: { pivot: [5.5, 19.75] },
  },
  steps: [
    [
      {
        part: "hand",
        keyframes: { y: [0, -1.5, 0.2, 0], rotate: [0, -6, 1.5, 0] },
        times: [0, 0.35, 0.68, 1],
        ease: [PUMP, GIVE, SETTLE],
        duration: 0.7,
      },
    ],
  ],
  // At 1.5 the pumped thumb's tip and the fingers' corner (stroke included)
  // stay inside the box.
  intensity: { min: 0.5, max: 1.5 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
