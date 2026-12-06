import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// video: it records. The lens housing on the camera's front is the actor; the
// body is the stage and holds still. The housing pushes forward (to the right,
// the way the lens faces) a little, as a lens racks out when recording
// starts, then draws back past its rest a touch and settles. Pure
// translation, so no stroke changes weight; the housing's open ends stay
// tucked under the body's right side stroke (their round caps cover the gap
// up to a 1.5-unit push).
//
// Timing: an in-out push that arrives softly, a short hold while it records,
// an in-out return and a settle onto the static frame, so a loop repeats with
// no seam.
const PUSH: CubicBezier = [0.45, 0, 0.25, 1];
const SETTLE: CubicBezier = [0.3, 0.7, 0.3, 1];

const motion: IconMotionFile = {
  parts: {
    housing: { pivot: [15.25, 12] },
  },
  steps: [
    [
      {
        part: "housing",
        keyframes: { x: [0, 1, 1, -0.1, 0] },
        times: [0, 0.35, 0.5, 0.82, 1],
        ease: [PUSH, PUSH, PUSH, SETTLE],
        duration: 0.8,
      },
    ],
  ],
  // At 1.5 the housing's caps just meet the body's stroke.
  intensity: { min: 0.5, max: 1.5 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
