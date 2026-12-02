import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// bot: it tilts its head, curious. The head (with its antenna, ears and
// eyes, one part) is the actor; it turns about its neck, the bottom centre
// [12, 19.25], so the antenna tip travels furthest and bobs with the head as
// one rigid piece. It leans over, holds the quizzical pose while easing a
// touch back, and returns upright with a small settle. A turn only, so no
// stroke changes weight. Told from smile (tilt with chuckle hops) and
// palette (a tilt about its thumb hole) by the neck pivot and the long
// held lean.
//
// Timing: the lean is an in-out that slows into the pose; the hold drifts
// back a hair; the return is an in-out with a small overshoot, and the last
// leg eases onto the static frame, so a loop tilts again with no seam.
const LEAN: CubicBezier = [0.4, 0, 0.2, 1];
const HOLD: CubicBezier = [0.45, 0, 0.55, 1];
const RETURN: CubicBezier = [0.5, 0, 0.3, 1];
const SETTLE: CubicBezier = [0.3, 0.6, 0.3, 1];

const motion: IconMotionFile = {
  parts: {
    head: { pivot: [12, 19.25] },
  },
  steps: [
    [
      {
        part: "head",
        keyframes: { rotate: [0, -10, -8.5, 1.5, 0] },
        times: [0, 0.3, 0.56, 0.84, 1],
        ease: [LEAN, HOLD, RETURN, SETTLE],
        duration: 0.85,
      },
    ],
  ],
  // At 1.5 (a 15° lean) the left ear and the head's lower corner (stroke
  // included) stay inside the box.
  intensity: { min: 0.5, max: 1.5 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
