import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// smartphone: it vibrates. The whole phone (body and home bar, one part) is
// the actor; it buzzes side to side in quick, small, decaying shakes, as a
// phone on silent does on a table, and comes to rest centred. A translate
// with a hair of twist about its middle (a buzzing phone skitters, it doesn't
// slide); no stroke changes weight.
//
// Timing: evenly spaced shakes (a motor keeps its rate), each leg an in-out so
// the reversals are crisp but not jerky, the amplitude decaying to zero and
// the last leg easing onto the static frame, so a loop buzzes again with no
// seam.
const SHAKE: CubicBezier = [0.4, 0, 0.6, 1];
const LAND: CubicBezier = [0.25, 0.6, 0.35, 1];

const motion: IconMotionFile = {
  parts: {
    phone: { pivot: [12, 12] },
  },
  steps: [
    [
      {
        part: "phone",
        keyframes: {
          x: [0, -0.75, 0.75, -0.7, 0.65, -0.5, 0.35, -0.15, 0],
          rotate: [0, -1.5, 1.5, -1.4, 1.3, -1, 0.7, -0.3, 0],
        },
        times: [0, 0.11, 0.23, 0.35, 0.47, 0.59, 0.71, 0.84, 1],
        ease: [SHAKE, SHAKE, SHAKE, SHAKE, SHAKE, SHAKE, SHAKE, LAND],
        duration: 0.55,
      },
    ],
  ],
  // At 2 the phone's side (stroke included) is about 4 inside the box.
  intensity: { min: 0.5, max: 2 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
