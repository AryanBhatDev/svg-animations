import type { CubicBezier } from "@/lib/engine";
import { SWING_EASE } from "@/lib/engine/runtime-constants.generated";
import type { IconMotionFile } from "@/lib/icons/source";

// mail: the envelope opens. The flap is the actor; the envelope body is the
// stage and holds still. The flap's two ends sit on the envelope's top edge
// (y = 6.5), and that edge is its hinge ([12, 6.5]): the ends never move, so
// the flap visibly folds along the top edge. Seen face on, folding it back is
// a scaleY through the hinge: the V flattens to edge-on, then flips up past
// the top edge and stands above the envelope, foreshortened (-0.75: tilted
// back, not laid flat), a point above an open envelope. It swings a touch
// past (-0.82), settles, and holds so the open envelope reads, then folds
// back down and closes. The art keeps headroom above the envelope for this.
//
// Timing: flicked open (fast, slowing as it rises), a short settle, a held
// beat, then laid back down with an in-out onto the static frame, so a loop
// repeats with no seam. A flip cannot be done halfway (short of edge-on it
// never opens), so intensity is fixed.
const FLICK: CubicBezier = [0.25, 0.8, 0.35, 1];

const motion: IconMotionFile = {
  parts: {
    flap: { pivot: [12, 6.5] },
  },
  steps: [
    [
      {
        part: "flap",
        keyframes: { scaleY: [1, -0.82, -0.75, -0.75, 1] },
        times: [0, 0.34, 0.46, 0.62, 1],
        ease: [FLICK, SWING_EASE, SWING_EASE, SWING_EASE],
        duration: 0.85,
      },
    ],
  ],
  seamless: true,
  dials: { intensity: false, loop: true },
};

export default motion;
