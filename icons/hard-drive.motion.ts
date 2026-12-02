import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// hard-drive: it hums. The whole drive (case, divider and its two lights, one
// part) is the actor; a spinning platter inside sets it trembling. The tremor
// is vertical, fine and fast, and holds an even amplitude through the middle
// (a motor at speed hums steadily), ramping up from rest and back down onto
// it. That is what tells it from smartphone's buzz, which skitters side to
// side with a twist and decays. A translate only, so no stroke changes weight.
//
// Timing: evenly spaced shakes (the motor keeps its rate), each leg an in-out
// so the reversals are crisp, and the last leg easing onto the static frame,
// so a loop hums on with no seam.
const SHAKE: CubicBezier = [0.4, 0, 0.6, 1];
const LAND: CubicBezier = [0.25, 0.6, 0.35, 1];

const motion: IconMotionFile = {
  parts: {
    drive: { pivot: [12, 20] },
  },
  steps: [
    [
      {
        part: "drive",
        keyframes: { y: [0, -0.25, 0.4, -0.4, 0.4, -0.4, 0.4, -0.25, 0] },
        times: [0, 0.1, 0.22, 0.34, 0.46, 0.58, 0.7, 0.84, 1],
        ease: [SHAKE, SHAKE, SHAKE, SHAKE, SHAKE, SHAKE, SHAKE, LAND],
        duration: 0.6,
      },
    ],
  ],
  // At 2 the drive trembles 0.8 either way; its top (stroke included) stays
  // 3.45 inside the box and its base 2.45.
  intensity: { min: 0.5, max: 2 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
