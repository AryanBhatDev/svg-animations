import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// phone-off: the call is ended. The handset (phone's, mirrored so the slash
// crosses its band) is the actor; the slash (the *-off icons') is the stage
// and holds still. An off icon is the thing stopped, so it doesn't ring
// (phone's rattle): it is hung up. The handset drops straight down onto the
// cradle, gives a small bounce on landing, rests there a beat, and is lifted
// back to rest with no rebound. Pure translation, so the stroke keeps its
// weight.
//
// Timing: an ease-in fall into the impact, a short ease-out rebound and an
// ease-in settle back down, a hold, then an in-out lift that eases onto the
// static frame, so a loop repeats with no seam.
const FALL: CubicBezier = [0.55, 0, 1, 0.45];
const REBOUND: CubicBezier = [0.22, 1, 0.36, 1];
const LAND: CubicBezier = [0.55, 0, 0.85, 0.4];
const LIFT: CubicBezier = [0.45, 0, 0.55, 1];

const motion: IconMotionFile = {
  parts: {
    handset: { pivot: [12, 12] },
  },
  steps: [
    [
      {
        part: "handset",
        keyframes: { y: [0, 1.5, 1.1, 1.5, 1.5, 0] },
        times: [0, 0.25, 0.35, 0.45, 0.62, 1],
        ease: [FALL, REBOUND, LAND, LIFT, LIFT],
        duration: 0.85,
      },
    ],
  ],
  // At 1.5 the handset's bottom (y 20, stroke included 20.75) drops to 23.
  intensity: { min: 0.5, max: 1.5 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
