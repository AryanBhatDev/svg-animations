import type { CubicBezier } from "@/lib/engine";
import { SWING_EASE } from "@/lib/engine/runtime-constants.generated";
import type { IconMotionFile } from "@/lib/icons/source";

// volume-x: no sound. The cross is the actor; the speaker (volume's,
// verbatim) is the stage and holds still. Where volume's waves push out, the
// cross shakes once, side to side like a head saying no, decaying to rest.
// Pure translation, so its strokes keep their weight; it never reaches the
// speaker's cone.
//
// Timing: a shake keeps its rhythm as it decays, so the swings are evenly
// spaced: a quick ease-out first leg, in-out legs after, the last easing
// onto the static frame, so a loop repeats with no seam.
const KICK: CubicBezier = [0.61, 1, 0.88, 1];
const times = [0, 0.2, 0.4, 0.6, 0.8, 1];

const motion: IconMotionFile = {
  parts: {
    cross: { pivot: [18, 12] },
  },
  steps: [
    [
      {
        part: "cross",
        keyframes: { x: [0, 1, -0.8, 0.45, -0.15, 0] },
        times,
        ease: [KICK, SWING_EASE, SWING_EASE, SWING_EASE, SWING_EASE],
        duration: 0.6,
      },
    ],
  ],
  // At 2 the cross's right caps reach 23.5, inside the box.
  intensity: { min: 0.5, max: 2 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
