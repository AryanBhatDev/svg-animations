import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// bell-off: a muted bell. The bell (crown, body and clapper as one part:
// bell's geometry verbatim) is the actor; the slash (eye-off's, verbatim)
// is the stage and holds still. An off icon is the thing stopped, so the
// bell never rings: it starts one swing from its crown, [12, 3], and is
// stopped short, pulled straight back to rest with no ring-out. The clapper
// moves with the body, so it never strikes: a muffled swing, not bell's
// decaying ring.
//
// Timing: struck at rest it leaves fast and slows (a sine ease-out); the
// return is damped, an in-out that dips a hair past rest and settles onto
// the static frame, so a loop repeats with no seam.
const STRUCK: CubicBezier = [0.61, 1, 0.88, 1];
const DAMP: CubicBezier = [0.45, 0, 0.55, 1];
const SETTLE: CubicBezier = [0.3, 0.7, 0.3, 1];

const motion: IconMotionFile = {
  parts: {
    bell: { pivot: [12, 3] },
  },
  steps: [
    [
      {
        part: "bell",
        keyframes: { rotate: [0, 7, -1, 0] },
        times: [0, 0.3, 0.72, 1],
        ease: [STRUCK, DAMP, SETTLE],
        duration: 0.6,
      },
    ],
  ],
  // At 1.5 (10.5°) the rim's corner (stroke included) stays over a unit
  // inside the box.
  intensity: { min: 0.5, max: 1.5 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
