import type { CubicBezier } from "@/lib/engine";
import { SWING_EASE } from "@/lib/engine/runtime-constants.generated";
import type { IconMotionFile } from "@/lib/icons/source";

// database: a disc is stacked. The cylinder is three discs; the top disc is
// the actor and the two below it are the stage (the stack) and hold still.
// The top disc lifts two and a half units off the stack (enough for a clear
// gap between its rim and the stack's top edge at 24 px), hangs a beat, then
// drops back onto the stack, bounces a hair and settles. It only travels, so
// its strokes keep their weight.
//
// Two discs rising together can't read here: a gap between stacked rims only
// shows once it is wider than the stroke (1.5), and the box has no room for
// two such gaps, so only the top disc moves.
//
// Timing: the lift is an ease-out; the drop is an ease-in into its impact;
// the bounce eases onto the static frame, so a loop repeats with no seam.
const LIFT: CubicBezier = [0.25, 0.8, 0.35, 1];
const DROP: CubicBezier = [0.55, 0, 0.85, 0.5];

const motion: IconMotionFile = {
  parts: {
    top: { pivot: [12, 10.5] },
  },
  steps: [
    [
      {
        part: "top",
        keyframes: { y: [0, -2.5, -2.55, 0, -0.2, 0] },
        times: [0, 0.32, 0.45, 0.72, 0.85, 1],
        ease: [LIFT, SWING_EASE, DROP, SWING_EASE, SWING_EASE],
        duration: 0.85,
      },
    ],
  ],
  // At 1.45 the top disc rises 3.7, its stroke 0.05 from the top edge.
  intensity: { min: 0.5, max: 1.45 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
