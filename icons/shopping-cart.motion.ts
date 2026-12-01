import type { CubicBezier } from "@/lib/engine";
import { SWING_EASE } from "@/lib/engine/runtime-constants.generated";
import type { IconMotionFile } from "@/lib/icons/source";

// shopping-cart: it rolls. The cart is pushed by its handle and rolls forward
// (the way it faces, to the right) on its wheels, then rolls back to where
// it stood. The whole cart is the actor; it travels level, as a cart on
// wheels does, with no tilt.
//
// Timing: the push is an impulse, quick off the mark and coasting to a stop
// (an ease-out); the roll back is an in-out that eases onto the static frame,
// so a loop pushes again with no seam.
const PUSH: CubicBezier = [0.2, 0.8, 0.4, 1];

const motion: IconMotionFile = {
  parts: {
    cart: { pivot: [12.75, 20.75] },
  },
  steps: [
    [
      {
        part: "cart",
        keyframes: { x: [0, 1.5, 0] },
        times: [0, 0.4, 1],
        ease: [PUSH, SWING_EASE],
        duration: 0.65,
      },
    ],
  ],
  // Past 1.5 the basket's front would leave the right of the box.
  intensity: { min: 0.5, max: 1.5 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
