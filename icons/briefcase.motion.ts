import type { CubicBezier } from "@/lib/engine";
import { SWING_EASE } from "@/lib/engine/runtime-constants.generated";
import type { IconMotionFile } from "@/lib/icons/source";

// briefcase: it is picked up by its handle. The whole case (body, handle and
// seam, one part) is the actor; there is no stage drawn (the floor is
// implied). It is lifted by the handle, so it hangs from it: as it rises it
// tips a little about the handle's grip [12, 4.25] and swings back level
// while it is held, then it is set down and settles. One lift; the tip is
// only the hanging weight answering it. Translate and a small turn, so no
// stroke changes weight.
//
// Timing: the lift coasts to a stop at the top (an ease-out); the hold is a
// pendulum's in-out; the case is lowered with an in-out and lands with a tiny
// give that eases onto the static frame, so a loop repeats with no seam.
const LIFT: CubicBezier = [0.2, 0.8, 0.35, 1];
const LOWER: CubicBezier = [0.45, 0, 0.3, 1];
const LAND: CubicBezier = [0.3, 0.7, 0.4, 1];
const times = [0, 0.3, 0.55, 0.85, 1];
const ease = [LIFT, SWING_EASE, LOWER, LAND];

const motion: IconMotionFile = {
  parts: {
    case: { pivot: [12, 4.25] },
  },
  steps: [
    [
      {
        part: "case",
        keyframes: { y: [0, -1.5, -1.45, 0.12, 0], rotate: [0, -3, 1.5, 0, 0] },
        times,
        ease,
        duration: 0.85,
      },
    ],
  ],
  // At 1.6 the lifted handle (stroke included) is a unit inside the top edge
  // and the tipped bottom corner stays inside the sides.
  intensity: { min: 0.5, max: 1.6 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
