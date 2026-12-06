import type { CubicBezier } from "@/lib/engine";
import { SWING_EASE } from "@/lib/engine/runtime-constants.generated";
import type { IconMotionFile } from "@/lib/icons/source";

// gauge: a reading revs up. The needle (and its hub) is the actor; the dial
// arc is the stage and holds still. The needle rests low on the dial,
// pointing up-left. It swings clockwise up the dial about its hub
// ([12, 13]) as if the engine were revved: fast, overshooting to 80°, a
// needle's flutter back and forth at the top, then it falls back down to the
// low reading and settles. Rotate only, so no stroke changes weight.
//
// Told apart from clock, timer and history (hands that go round the face,
// sweep, tick or rewind): a gauge needle never goes round, it swings up its
// arc and back, with a flutter at the peak.
//
// Timing: an impulse ease-out up, two short sine flutter legs, and a long
// in-out fall back onto the static frame, 0.85 s, so a loop repeats with no
// seam.
const REV: CubicBezier = [0.16, 1, 0.3, 1];
const FALL: CubicBezier = [0.45, 0, 0.3, 1];

const motion: IconMotionFile = {
  parts: {
    needle: { pivot: [12, 13] },
  },
  steps: [
    [
      {
        part: "needle",
        keyframes: { rotate: [0, 80, 70, 75, 0] },
        times: [0, 0.3, 0.42, 0.52, 1],
        ease: [REV, SWING_EASE, SWING_EASE, FALL],
        duration: 0.85,
      },
    ],
  ],
  // At 1.75 the needle swings 140°, pointing right, short of the dial's
  // end; it always stays inside the ring.
  intensity: { min: 0.5, max: 1.75 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
