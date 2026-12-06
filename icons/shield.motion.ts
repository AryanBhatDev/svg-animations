import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// shield: it takes a hit. The whole shield is the actor (one part); the blow
// is unseen, struck on its upper right. The shield is knocked back the way
// the blow travels: it jolts left and its top tips away from the hit, turning
// about the grip behind its middle, [12, 14], then the arm braces and brings
// it back, a little past upright, and it settles square again. One jolt and
// a recovery, never a wobble.
//
// Timing: the knock is an impulse (very fast out, braking hard, 0.12 of the
// play); the brace pushes back with an in-out; the last leg is a swing onto
// the static frame, so a loop repeats with no seam.
const KNOCK: CubicBezier = [0.16, 1, 0.3, 1];
const BRACE: CubicBezier = [0.45, 0, 0.35, 1];
const SETTLE: CubicBezier = [0.3, 0.7, 0.3, 1];

const motion: IconMotionFile = {
  parts: {
    shield: { pivot: [12, 14] },
  },
  steps: [
    [
      {
        part: "shield",
        keyframes: { x: [0, -1, 0.15, 0], rotate: [0, -6, 1, 0] },
        times: [0, 0.16, 0.62, 1],
        ease: [KNOCK, BRACE, SETTLE],
        duration: 0.65,
      },
    ],
  ],
  intensity: { min: 0.5, max: 1.5 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
