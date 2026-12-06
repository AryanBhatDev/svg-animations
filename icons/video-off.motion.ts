import type { CubicBezier } from "@/lib/engine";
import { SWING_EASE } from "@/lib/engine/runtime-constants.generated";
import type { IconMotionFile } from "@/lib/icons/source";

// video-off: a camera switched off. The camera (video's body and lens
// housing, verbatim, one part) is the actor; the slash (eye-off's) is the
// stage and holds still. An off icon is the thing stopped, so the lens never
// racks out to record: the whole camera gives one short shake, side to side,
// and is held still, damped to rest within a swing and a half. Pure
// translation, so no stroke changes weight.
//
// Timing: evenly spaced swings, a quick ease-out first leg, in-out legs
// after, the last easing onto the static frame, so a loop repeats with no
// seam.
const KICK: CubicBezier = [0.61, 1, 0.88, 1];
const times = [0, 0.25, 0.5, 0.75, 1];

const motion: IconMotionFile = {
  parts: {
    camera: { pivot: [11.5, 12] },
  },
  steps: [
    [
      {
        part: "camera",
        keyframes: { x: [0, -0.75, 0.5, -0.15, 0] },
        times,
        ease: [KICK, SWING_EASE, SWING_EASE, SWING_EASE],
        duration: 0.55,
      },
    ],
  ],
  // At 1.5 the body's left stroke reaches 0.875, inside the box.
  intensity: { min: 0.5, max: 1.5 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
