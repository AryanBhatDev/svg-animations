import type { CubicBezier } from "@/lib/engine";
import { SWING_EASE } from "@/lib/engine/runtime-constants.generated";
import type { IconMotionFile } from "@/lib/icons/source";

// arrow-up-down: the order swaps. The two arrows are the actors; there is no
// stage. At the same moment each travels its own way, the up arrow up and the
// down arrow down, so the two slide past each other side by side, then both
// come back to rest. Each gathers first (a small move against its heading),
// darts a unit and a half, and coasts home (arrow-up's travel, shared).
//
// Timing: the gather is a gentle in-out; the dart is an impulse, fast off the
// mark and slowing at its furthest; the return is an in-out onto the static
// frame, so a loop repeats with no seam. Both arrows share times and eases,
// mirrored in direction.
const DART: CubicBezier = [0.2, 0.9, 0.3, 1];

const travel = (dir: 1 | -1) => ({
  keyframes: { y: [0, -0.5 * dir, 1.5 * dir, 0] },
  times: [0, 0.25, 0.55, 1],
  ease: [SWING_EASE, DART, SWING_EASE],
  duration: 0.7,
});

const motion: IconMotionFile = {
  parts: {
    up: { pivot: [7.5, 12] },
    down: { pivot: [16.5, 12] },
  },
  steps: [
    [
      { part: "up", ...travel(-1) },
      { part: "down", ...travel(1) },
    ],
  ],
  // At 2.5 each tip's stroke stops a quarter unit inside the box's edge.
  intensity: { min: 0.5, max: 2.5 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
