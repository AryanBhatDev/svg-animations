import type { CubicBezier } from "@/lib/engine";
import { SWING_EASE } from "@/lib/engine/runtime-constants.generated";
import type { IconMotionFile } from "@/lib/icons/source";

// umbrella: it is held up against the weather. The umbrella (canopy, shaft,
// hook and tip, one rigid part) is the actor; there is no stage. It rocks on
// its handle: the pivot is where the hand holds it, the foot of the shaft
// above the hook, [12, 19], so the canopy sways wide overhead while the hook
// barely moves, as a gust tips an umbrella in the hand and it rights itself.
//
// Timing: a held umbrella sways like an inverted pendulum that the hand damps,
// so the swings decay over even beats; the gust's first push leaves rest at
// speed and slows to its peak (a sine ease-out), every later leg is a sine
// in-out, and the last eases onto the static frame. Told from bell (which
// hangs and rings from its crown): this tips from below and settles in fewer,
// slower swings.
const GUST: CubicBezier = [0.61, 1, 0.88, 1];

const motion: IconMotionFile = {
  parts: {
    umbrella: { pivot: [12, 19] },
  },
  steps: [
    [
      {
        part: "umbrella",
        keyframes: { rotate: [0, 7, -4.5, 2, 0] },
        times: [0, 0.25, 0.5, 0.75, 1],
        ease: [GUST, SWING_EASE, SWING_EASE, SWING_EASE],
        duration: 0.85,
      },
    ],
  ],
  // At 1.5 the canopy's left corner swings to 1.1 inside the box's edge.
  intensity: { min: 0.5, max: 1.5 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
