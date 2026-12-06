import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// thumbs-down: rejected. thumbs-up's hand turned over (mirrored about
// y 12). The hand and its cuff (one part) are the actor: the fist pumps down
// with a small twist about the wrist's top [5.5, 4.25], the way a thumbs-down
// is pushed at someone, bobs a touch above rest with a small counter-twist,
// and settles. Drop and twist share one set of keys, so they read as one
// pump. Translate and turn only, so no stroke changes weight.
//
// The mirror of thumbs-up's pump, but pushed: the downward leg is a firmer
// press (it gathers, then lands) where thumbs-up's leaves fast and floats.
//
// Timing: the press gathers and lands; the bob is an in-out; the settle
// eases onto the static frame, so a loop repeats with no seam.
const PRESS: CubicBezier = [0.45, 0, 0.2, 1];
const GIVE: CubicBezier = [0.45, 0, 0.55, 1];
const SETTLE: CubicBezier = [0.3, 0.6, 0.3, 1];

const motion: IconMotionFile = {
  parts: {
    hand: { pivot: [5.5, 4.25] },
  },
  steps: [
    [
      {
        part: "hand",
        keyframes: { y: [0, 1.5, -0.2, 0], rotate: [0, 6, -1.5, 0] },
        times: [0, 0.36, 0.68, 1],
        ease: [PRESS, GIVE, SETTLE],
        duration: 0.7,
      },
    ],
  ],
  // At 1.5 the pushed thumb's tip and the fingers' corner (stroke included)
  // stay inside the box.
  intensity: { min: 0.5, max: 1.5 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
