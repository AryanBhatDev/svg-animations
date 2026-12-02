import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// headset: someone on the line is listening. The whole headset (band, cups
// and boom mic, one part) is the actor; there is no stage. It tilts to one
// side, the way a head cocks to listen, holds there a moment, and comes back
// upright a hair past rest and settles. The pivot is the centre of the band's
// arc, [12, 12], where the wearer's head is, so the band turns round the
// head. Told from headphones, whose set nods down and up on the beat: this
// one leans sideways and holds.
//
// Timing: an in-out lean, a hold (listening), an in-out return a touch past
// rest and a settle onto the static frame, so a loop repeats with no seam.
const LEAN: CubicBezier = [0.45, 0, 0.55, 1];
const SETTLE: CubicBezier = [0.3, 0.7, 0.3, 1];

const motion: IconMotionFile = {
  parts: {
    headset: { pivot: [12, 12] },
  },
  steps: [
    [
      {
        part: "headset",
        keyframes: { rotate: [0, -8, -8, 1, 0] },
        times: [0, 0.32, 0.55, 0.84, 1],
        ease: [LEAN, LEAN, LEAN, SETTLE],
        duration: 0.85,
      },
    ],
  ],
  // At 1.75 (14°) the left cup's lower corner and the boom's end (stroke
  // included) stay inside the box.
  intensity: { min: 0.5, max: 1.75 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
