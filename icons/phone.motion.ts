import type { CubicBezier } from "@/lib/engine";
import { SWING_EASE } from "@/lib/engine/runtime-constants.generated";
import type { IconMotionFile } from "@/lib/icons/source";

// phone: it rings. The handset is the actor (the whole icon). An old phone's
// handset rattles in its cradle when the bell rings: it rocks quickly back
// and forth about its middle, a short burst that dies away, then lies still.
// The pivot is the middle of the handset's band, so both ends (earpiece and
// mouthpiece) rattle by the same amount.
//
// Timing: evenly spaced keys (a rattle keeps its beat), a sine ease-out on
// the first struck leg and a pendulum swing on every later one; the burst
// holds its amplitude for two beats, then decays to rest, and the last leg
// eases onto the static frame, so a loop repeats with no seam.
const STRIKE: CubicBezier = [0.33, 1, 0.68, 1];

const motion: IconMotionFile = {
  parts: {
    handset: { pivot: [11, 13] },
  },
  steps: [
    [
      {
        part: "handset",
        keyframes: { rotate: [0, -7, 7, -7, 6, -4, 2.5, -1, 0] },
        times: [0, 0.125, 0.25, 0.375, 0.5, 0.625, 0.75, 0.875, 1],
        ease: [STRIKE, SWING_EASE, SWING_EASE, SWING_EASE, SWING_EASE, SWING_EASE, SWING_EASE, SWING_EASE],
        duration: 0.7,
      },
    ],
  ],
  // Every point of the handset is within ~11.5 of the pivot; at 1.5 (±10.5°)
  // its ends (stroke included) stay over a unit inside the box.
  intensity: { min: 0.5, max: 1.5 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
