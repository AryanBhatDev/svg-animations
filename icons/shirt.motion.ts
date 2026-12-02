import type { CubicBezier } from "@/lib/engine";
import { SWING_EASE } from "@/lib/engine/runtime-constants.generated";
import type { IconMotionFile } from "@/lib/icons/source";

// shirt: it sways on its hanger. The shirt and the hanger's hook (one part)
// are the actor; the rail the hook hangs on is the unseen stage. The shirt
// turns about the top of the hook [12, 2.75], the one point resting on the
// rail: nudged, it swings in a decaying pendulum and comes to rest hanging
// straight. A turn only, so no stroke changes weight.
//
// Timing: a pendulum keeps its period as it decays, so the swings are evenly
// spaced; the nudged first leg leaves at full speed and slows to its peak (a
// sine ease-out), every later leg is a pendulum's sine in-out, and the last
// eases onto the static frame, so a loop swings again with no seam.
const NUDGED: CubicBezier = [0.61, 1, 0.88, 1];
const times = [0, 0.2, 0.4, 0.6, 0.8, 1];

const motion: IconMotionFile = {
  parts: {
    shirt: { pivot: [12, 2.75] },
  },
  steps: [
    [
      {
        part: "shirt",
        keyframes: { rotate: [0, 6, -4, 2.25, -1, 0] },
        times,
        ease: [NUDGED, SWING_EASE, SWING_EASE, SWING_EASE, SWING_EASE],
        duration: 0.9,
      },
    ],
  ],
  // At 2 (a 12° first swing) the swung sleeve's tip (stroke included) is
  // still about half a unit inside the box.
  intensity: { min: 0.5, max: 2 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
