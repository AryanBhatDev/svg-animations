import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// container: a shipping container is craned. The container with its sling
// and hook (one part) is the actor; there is no drawn stage, the ground is
// where it rests. A crane takes up the slack and hoists it steadily, holds it
// aloft a beat, then lowers it and sets it down with a small give as its
// weight lands, and settles. It only travels, so every stroke keeps its
// weight.
//
// Told apart from package (a quick hop with a crouch and a squash) and
// briefcase/shopping-bag (lifted by a handle, briskly): the crane's lift is
// slow and even, held, and set down heavily.
//
// Timing: the hoist is a slow in-out (a winch winding up and slowing); the
// hold is still; the lowering is an in-out that brakes just as it lands; the
// give is a short sink below rest that eases back onto the static frame, so a
// loop repeats with no seam.
const HOIST: CubicBezier = [0.5, 0, 0.4, 1];
const HOLD: CubicBezier = [0, 0, 1, 1];
const LOWER: CubicBezier = [0.45, 0, 0.6, 1];
const SETTLE: CubicBezier = [0.3, 0.6, 0.35, 1];

const motion: IconMotionFile = {
  parts: {
    container: { pivot: [12, 19.5] },
  },
  steps: [
    [
      {
        part: "container",
        keyframes: { y: [0, -2, -2, 0.25, 0] },
        times: [0, 0.4, 0.55, 0.86, 1],
        ease: [HOIST, HOLD, LOWER, SETTLE],
        duration: 0.9,
      },
    ],
  ],
  // At 1.25 the hoist is 2.5: the hook's cap reaches y 0.5, inside the box;
  // the give (0.31) keeps the floor of the container inside it too.
  intensity: { min: 0.5, max: 1.25 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
