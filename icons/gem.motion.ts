import type { CubicBezier } from "@/lib/engine";
import { SWING_EASE } from "@/lib/engine/runtime-constants.generated";
import type { IconMotionFile } from "@/lib/icons/source";

// gem: the gem turns a little in the light. The outline and the table line
// are the stage and hold still; the two facet lines inside are the actor.
// They swing together about the bottom point [12, 20.25], where every facet
// meets, so their tops slide along the girdle and the table as a cut stone's
// facets do when it turns on its axis: the stone seems to rotate while its
// silhouette stays put. One way, back past rest, and settles. Rotation only,
// so no stroke changes weight, and the point stays joined.
//
// Told apart from diamond-shaped siblings that rock as a whole (crown, star):
// only the facets move, so it reads as a turn in depth.
//
// Timing: a gentle push out (ease-out), then pendulum legs at an even period,
// the last easing onto the static frame, so a loop repeats with no seam.
const PUSH: CubicBezier = [0.25, 0.8, 0.4, 1];
const times = [0, 0.3, 0.62, 0.86, 1];

const motion: IconMotionFile = {
  parts: {
    facets: { pivot: [12, 20.25] },
  },
  steps: [
    [
      {
        part: "facets",
        keyframes: { rotate: [0, -5, 4, -1.5, 0] },
        times,
        ease: [PUSH, SWING_EASE, SWING_EASE, SWING_EASE],
        duration: 0.85,
      },
    ],
  ],
  // At 1.5 the facet tops travel about 2 along the girdle and stay inside
  // the outline.
  intensity: { min: 0.5, max: 1.5 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
