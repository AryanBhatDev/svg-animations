import type { CubicBezier } from "@/lib/engine";
import { SWING_EASE } from "@/lib/engine/runtime-constants.generated";
import type { IconMotionFile } from "@/lib/icons/source";

// piggy-bank: money is saved. The coin is the actor; the pig is the stage.
// The coin falls straight down onto the slot on the pig's back (1.5, until
// its edge meets the back) and the pig takes it: it rocks forward on its
// front feet ([15.5, 20.5], the pivot where they meet the ground), the rear
// lifting a touch, as if gulping the coin, then rocks back a little past
// level and settles. As the rear rises the coin is bumped back up to its
// place above the slot, ready for the next. The pig's reaction starts at the
// coin's impact and is small (4°). Translate and rotate only, so no stroke
// changes weight.
//
// Told apart from banknote (a note rocking about its bottom edge), wallet (a
// flap opening) and cart-plus (a plus dropped through the rim): here the
// container itself reacts, rocking on its feet.
//
// Timing: an ease-in fall into the impact, then the rock: an ease-out tip, a
// sine swing back and a sine settle onto the static frame; the coin's lift
// is one in-out leg over the rock. 0.8 s, so a loop repeats with no seam.
const FALL: CubicBezier = [0.55, 0, 0.85, 0.45];
const LIFT: CubicBezier = [0.45, 0, 0.35, 1];
const TIP: CubicBezier = [0.2, 0.8, 0.35, 1];

const motion: IconMotionFile = {
  parts: {
    pig: { pivot: [15.5, 20.5] },
    coin: { pivot: [11.5, 3.5] },
  },
  steps: [
    [
      {
        part: "coin",
        keyframes: { y: [0, 1.5, 0] },
        times: [0, 0.375, 1],
        ease: [FALL, LIFT],
        fixed: ["y"],
        duration: 0.8,
      },
      {
        part: "pig",
        keyframes: { rotate: [0, 0, 4, -1, 0] },
        times: [0, 0.375, 0.6, 0.8, 1],
        ease: [[0, 0, 1, 1], TIP, SWING_EASE, SWING_EASE],
        duration: 0.8,
      },
    ],
  ],
  // The coin's fall is fixed (it stops where it meets the back; any further
  // would cut into the pig), so intensity scales only the pig's rock: at 1.5
  // (6°) the snout stays well inside the box's right edge.
  intensity: { min: 0.5, max: 1.5 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
