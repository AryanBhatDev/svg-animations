import type { CubicBezier } from "@/lib/engine";
import { SWING_EASE } from "@/lib/engine/runtime-constants.generated";
import type { IconMotionFile } from "@/lib/icons/source";

// arrow-up-right: the arrow leaves for somewhere else. The whole arrow (shaft
// and corner head) is the actor; there is no stage. It draws back half a unit
// down its own line, darts a unit and a half out along the diagonal, up and to
// the right, the way it points, and coasts back to rest. x and y share every
// key, so it never strays off its 45° line.
//
// Timing: the draw-back is a gentle in-out; the dart is an impulse, fast off
// the mark and slowing at its furthest point; the return is an in-out that
// settles onto the static frame, so a loop repeats it seamlessly.
const DART: CubicBezier = [0.2, 0.9, 0.3, 1];
const times = [0, 0.25, 0.55, 1];
const ease = [SWING_EASE, DART, SWING_EASE];

const motion: IconMotionFile = {
  parts: {
    arrow: { pivot: [12, 12] },
  },
  steps: [
    [
      {
        part: "arrow",
        keyframes: { x: [0, -0.5, 1.5, 0], y: [0, 0.5, -1.5, 0] },
        times,
        ease,
        duration: 0.65,
      },
    ],
  ],
  // At 2 the corner's stroke is three units out on each axis, still inside
  // the 24×24 box with room to spare; the dial stops there like arrow-right's.
  intensity: { min: 0.5, max: 2 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
