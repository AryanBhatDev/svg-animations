import type { CubicBezier } from "@/lib/engine";
import { SWING_EASE } from "@/lib/engine/runtime-constants.generated";
import type { IconMotionFile } from "@/lib/icons/source";

// cart-plus: the item goes in. The plus is the actor: it hangs above the
// basket, falls 6 units through the open top into the basket (its bar lands
// in the middle of the basket, clear of the rim and the floor), and is lifted
// back out to its place. The cart is the stage (shopping-cart's art): it only
// reacts, dipping 0.75 on its wheels as the plus lands and springing back,
// carrying the plus with it. It never rolls, so it is told from shopping-cart.
//
// Timing: the fall accelerates into the landing (an ease-in); the dip starts
// on the landing and is over before the plus leaves; the plus rises home in
// an in-out that eases onto the static frame, so a loop repeats with no seam.
// The plus's fall is `fixed` (it always lands in the basket); intensity scales
// only the cart's dip.
const FALL: CubicBezier = [0.55, 0, 0.85, 0.4];
const GIVE: CubicBezier = [0.3, 0.9, 0.5, 1];
const LIFT: CubicBezier = [0.45, 0, 0.3, 1];

const motion: IconMotionFile = {
  parts: {
    cart: { pivot: [12.75, 20.75] },
    plus: { pivot: [13.5, 4.25] },
  },
  steps: [
    [
      {
        part: "plus",
        keyframes: { y: [0, 6, 6.75, 6, 6, 0] },
        times: [0, 0.36, 0.48, 0.6, 0.64, 1],
        ease: [FALL, GIVE, SWING_EASE, [0, 0, 1, 1], LIFT],
        fixed: ["y"],
        duration: 0.85,
      },
      {
        part: "cart",
        keyframes: { y: [0, 0, 0.75, 0, 0] },
        times: [0, 0.36, 0.48, 0.6, 1],
        ease: [[0, 0, 1, 1], GIVE, SWING_EASE, [0, 0, 1, 1]],
        duration: 0.85,
      },
    ],
  ],
  // At 1.5 the dipped wheels' strokes are 1.4 units above the box's floor.
  intensity: { min: 0.5, max: 1.5 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
