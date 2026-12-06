import type { CubicBezier } from "@/lib/engine";
import { SWING_EASE } from "@/lib/engine/runtime-constants.generated";
import type { IconMotionFile } from "@/lib/icons/source";

// tag: it swings on its hole. The tag is drawn hanging, point up, from the
// hole near its point (a price tag on its string); the whole tag (outline and
// hole, one part) is the actor and turns about the hole's centre [12, 8], the
// one point a hanging tag cannot move. Nudged, it swings in a decaying
// pendulum and comes to rest hanging straight. A turn only, so no stroke
// changes weight.
//
// Timing: a pendulum keeps its period as it decays, so the swings are evenly
// spaced; the nudged first leg leaves at full speed and slows to its peak (a
// sine ease-out), every later leg is a pendulum's sine in-out, and the last
// eases onto the static frame, so a loop swings again with no seam.
const NUDGED: CubicBezier = [0.61, 1, 0.88, 1];
const times = [0, 0.2, 0.4, 0.6, 0.8, 1];

const motion: IconMotionFile = {
  parts: {
    tag: { pivot: [12, 8] },
  },
  steps: [
    [
      {
        part: "tag",
        keyframes: { rotate: [0, 9, -6, 3.5, -1.5, 0] },
        times,
        ease: [NUDGED, SWING_EASE, SWING_EASE, SWING_EASE, SWING_EASE],
        duration: 0.8,
      },
    ],
  ],
  // At 2 (an 18° first swing) the tag's swung bottom corner (stroke
  // included) is still over two units inside the box.
  intensity: { min: 0.5, max: 2 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
