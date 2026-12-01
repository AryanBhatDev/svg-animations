import type { CubicBezier } from "@/lib/engine";
import { SWING_EASE } from "@/lib/engine/runtime-constants.generated";
import type { IconMotionFile } from "@/lib/icons/source";

// award: the medal swings on its ribbon. The medal hangs from a ribbon whose
// top edge is the one point that cannot move (where it is pinned); the
// medal and ribbon together (one part) are the actor and turn about the
// ribbon's top [12, 3.25]. Nudged, it swings in a decaying pendulum and
// comes to rest hanging straight. A turn only, so no stroke changes weight.
//
// Timing: a pendulum keeps its period as it decays, so the swings are evenly
// spaced; the nudged first leg leaves at full speed and slows to its peak (a
// sine ease-out), every later leg is a pendulum's sine in-out, and the last
// eases onto the static frame, so a loop swings again with no seam.
const NUDGED: CubicBezier = [0.61, 1, 0.88, 1];
const times = [0, 0.2, 0.4, 0.6, 0.8, 1];

const motion: IconMotionFile = {
  parts: {
    medal: { pivot: [12, 3.25] },
  },
  steps: [
    [
      {
        part: "medal",
        keyframes: { rotate: [0, 8, -5.5, 3, -1.25, 0] },
        times,
        ease: [NUDGED, SWING_EASE, SWING_EASE, SWING_EASE, SWING_EASE],
        duration: 0.85,
      },
    ],
  ],
  // At 1.5 (a 12° first swing) the medal's ring (stroke included) is still
  // over a unit inside the side, and the ribbon's top corners inside the top.
  intensity: { min: 0.5, max: 1.5 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
