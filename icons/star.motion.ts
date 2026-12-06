import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// star: earned. The star is the actor: it pops up in scale about its centre
// ([12, 12.75]) while giving a small twist, the way a badge is awarded, dips
// a touch below size with a small counter-twist, and settles. Scale and twist
// share one set of keys, so they read as a single pop, not two moves.
//
// Timing: the pop leaves fast and slows at its peak; the dip and the settle
// ease out onto the static frame, so a loop repeats with no seam.
const POP: CubicBezier = [0.2, 0.9, 0.35, 1];
const GIVE: CubicBezier = [0.45, 0, 0.55, 1];
const SETTLE: CubicBezier = [0.3, 0.6, 0.3, 1];

const motion: IconMotionFile = {
  parts: {
    star: { pivot: [12, 12.75] },
  },
  steps: [
    [
      {
        part: "star",
        keyframes: { scale: [1, 1.15, 0.96, 1], rotate: [0, -12, 3, 0] },
        times: [0, 0.35, 0.68, 1],
        ease: [POP, GIVE, SETTLE],
        duration: 0.7,
      },
    ],
  ],
  // At 1.5 the popped, twisted tips (stroke included) stay about half a unit
  // inside the box.
  intensity: { min: 0.5, max: 1.5 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
