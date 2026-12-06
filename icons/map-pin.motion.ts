import type { CubicBezier } from "@/lib/engine";
import { SWING_EASE } from "@/lib/engine/runtime-constants.generated";
import type { IconMotionFile } from "@/lib/icons/source";

// map-pin: it drops onto the spot. The pin (outline and hole, one part) is the
// actor; the map it marks is implied under its point. It hops 1.5 up, falls
// back onto its point, bounces a quarter unit off the map and lands. A
// translate only, so no stroke changes weight.
//
// Timing: the hop is an impulse that slows at the top (an ease-out); the fall
// gathers speed into the landing (an ease-in); the small bounce is a short
// coast up and the last leg eases back onto the static frame, so a loop
// repeats with no seam.
const HOP: CubicBezier = [0.2, 0.8, 0.35, 1];
const FALL: CubicBezier = [0.6, 0, 0.9, 0.5];
const BOUNCE: CubicBezier = [0.3, 0.7, 0.4, 1];

const motion: IconMotionFile = {
  parts: {
    pin: { pivot: [12, 21] },
  },
  steps: [
    [
      {
        part: "pin",
        keyframes: { y: [0, -1.5, 0, -0.25, 0] },
        times: [0, 0.38, 0.68, 0.84, 1],
        ease: [HOP, FALL, BOUNCE, SWING_EASE],
        duration: 0.7,
      },
    ],
  ],
  // At 1.3 the pin's top (stroke included) is within a few hundredths of the
  // box's top edge.
  intensity: { min: 0.5, max: 1.3 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
