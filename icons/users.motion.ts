import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// users: someone joining the group. The figure behind (head and shoulders,
// one part) is the actor: it steps a unit out to the side, from behind the
// one in front into view, pauses, and steps back into its place, a quarter
// unit past it and settling. The figure in front is the stage and holds still
// (it is not a part).
//
// Timing: the step out is an ease-out (a deliberate step that slows as it
// lands); the pause drifts a little; the step back is an in-out that passes
// rest, and the last leg eases onto the static frame, so a loop repeats with
// no seam.
const STEP: CubicBezier = [0.25, 0.8, 0.35, 1];
const HOLD: CubicBezier = [0.4, 0, 0.6, 1];
const BACK: CubicBezier = [0.5, 0, 0.5, 1];
const SETTLE: CubicBezier = [0.3, 0.7, 0.3, 1];

const motion: IconMotionFile = {
  parts: {
    behind: { pivot: [17, 20] },
  },
  steps: [
    [
      {
        part: "behind",
        keyframes: { x: [0, 1, 1.1, -0.25, 0] },
        times: [0, 0.3, 0.5, 0.82, 1],
        ease: [STEP, HOLD, BACK, SETTLE],
        duration: 0.8,
      },
    ],
  ],
  // At 1.5 the back figure's shoulder (stroke included) reaches within half a
  // unit of the box's right side.
  intensity: { min: 0.5, max: 1.5 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
