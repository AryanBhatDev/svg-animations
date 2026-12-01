import type { CubicBezier } from "@/lib/engine";
import { SWING_EASE } from "@/lib/engine/runtime-constants.generated";
import type { IconMotionFile } from "@/lib/icons/source";

// heart: it beats. The heart swells from its middle, [12, 12.5], in the
// lub-dub of a heartbeat: a strong beat, a short release, a softer second
// beat, then it relaxes back to rest.
//
// Timing: each beat is a contraction, quick to swell and slowing at its peak
// (an ease-out); each release is an in-out. The dub follows the lub closely
// and the relaxation takes the longest, as a heart's rest does, ending on the
// static frame so a loop beats on with no seam.
const BEAT: CubicBezier = [0.25, 0.8, 0.4, 1];

const motion: IconMotionFile = {
  parts: {
    heart: { pivot: [12, 12.5] },
  },
  steps: [
    [
      {
        part: "heart",
        keyframes: { scale: [1, 1.1, 1.01, 1.06, 1] },
        times: [0, 0.16, 0.34, 0.5, 1],
        ease: [BEAT, SWING_EASE, BEAT, SWING_EASE],
        duration: 0.75,
      },
    ],
  ],
  intensity: { min: 0.5, max: 2 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
