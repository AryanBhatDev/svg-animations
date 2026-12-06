import type { CubicBezier } from "@/lib/engine";
import { SWING_EASE } from "@/lib/engine/runtime-constants.generated";
import type { IconMotionFile } from "@/lib/icons/source";

// moon: it rocks, a cradle at night. The crescent is the actor; there is no
// stage. Its outer edge is a circle, so it rocks like a cradle on its rocker:
// it turns about the centre of that curve, [12, 12], tipping one way, then
// less the other, and comes to rest as a cradle settles.
//
// Timing: a rocking cradle is a pendulum, so the legs are evenly spaced and
// each is a sine in-out; the first leg starts from a gentle push (a sine
// ease-out). The swing dies away onto the static frame, so a loop repeats
// with no seam.
const PUSH: CubicBezier = [0.33, 0.6, 0.6, 1];

const motion: IconMotionFile = {
  parts: {
    crescent: { pivot: [12, 12] },
  },
  steps: [
    [
      {
        part: "crescent",
        keyframes: { rotate: [0, -10, 7, -3, 0] },
        times: [0, 0.25, 0.5, 0.75, 1],
        ease: [PUSH, SWING_EASE, SWING_EASE, SWING_EASE],
        duration: 0.9,
      },
    ],
  ],
  // The crescent turns about its own outer circle's centre, so it never
  // leaves the circle; past 1.5 the rock stops reading as gentle.
  intensity: { min: 0.5, max: 1.5 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
