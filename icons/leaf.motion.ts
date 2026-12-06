import type { CubicBezier } from "@/lib/engine";
import { SWING_EASE } from "@/lib/engine/runtime-constants.generated";
import type { IconMotionFile } from "@/lib/icons/source";

// leaf: it sways in the breeze. The leaf (its blade and the stem that runs
// through it as the midrib, one part) is the actor; there is no stage. It
// turns about the foot of its stem, [3.25, 20.75], where it hangs from the
// twig: a gust tips it back, it sways the other way less, and the sway dies
// away onto the static frame.
//
// Timing: a sway is a pendulum, so the legs are evenly spaced; the gust's
// first leg starts with a push (a sine ease-out) and every later leg is a
// swing in-out. The swing ends at 0, so a loop sways on with no seam. A
// rotate only, so no stroke changes weight.
const GUST: CubicBezier = [0.33, 0.6, 0.6, 1];
const times = [0, 0.2, 0.4, 0.6, 0.8, 1];

const motion: IconMotionFile = {
  parts: {
    leaf: { pivot: [3.25, 20.75] },
  },
  steps: [
    [
      {
        part: "leaf",
        keyframes: { rotate: [0, -6, 4, -2, 0.75, 0] },
        times,
        ease: [GUST, SWING_EASE, SWING_EASE, SWING_EASE, SWING_EASE],
        duration: 0.9,
      },
    ],
  ],
  // At 1.5 (a 9° gust) the tip, 24 out from the pivot, is still about half a
  // unit inside the top of the box.
  intensity: { min: 0.5, max: 1.5 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
