import type { CubicBezier } from "@/lib/engine";
import { SWING_EASE } from "@/lib/engine/runtime-constants.generated";
import type { IconMotionFile } from "@/lib/icons/source";

// compass: the needle finds its bearing. The ring is the stage and holds
// still; the needle (the diamond and its crossbar, one part) is the actor and
// turns on its pin at the ring's centre [12, 12]. Jolted off north, it swings
// back past north, then back again, each swing smaller, and comes to rest
// pointing north. A turn only, so no stroke changes weight.
//
// Timing: a damped needle keeps its period, so the swings are evenly spaced;
// the jolted first leg leaves at full speed and slows to its peak (a sine
// ease-out), every later leg is a pendulum's sine in-out, and the last eases
// onto the static frame, so a loop swings again with no seam.
const JOLTED: CubicBezier = [0.61, 1, 0.88, 1];
const times = [0, 0.18, 0.4, 0.6, 0.8, 1];

const motion: IconMotionFile = {
  parts: {
    needle: { pivot: [12, 12] },
  },
  steps: [
    [
      {
        part: "needle",
        keyframes: { rotate: [0, -26, 16, -8, 3, 0] },
        times,
        ease: [JOLTED, SWING_EASE, SWING_EASE, SWING_EASE, SWING_EASE],
        duration: 0.9,
      },
    ],
  ],
  // The needle turns inside the ring at any angle; 1.5 (a 39° first swing) is
  // as wild as a needle settling should look.
  intensity: { min: 0.5, max: 1.5 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
