import type { CubicBezier } from "@/lib/engine";
import { SWING_EASE } from "@/lib/engine/runtime-constants.generated";
import type { IconMotionFile } from "@/lib/icons/source";

// trending-down: a fall. trending-up mirrored: the line and its arrowhead are
// one actor; there is no stage. Every segment runs at 45°, so the line pushes
// down along its own slope (x = y): it draws back a quarter unit, pushes a
// unit down and to the right, eases back a hair past rest and settles. It
// only travels, so its stroke keeps its weight.
//
// Timing: as trending-up's. The draw-back is an in-out; the push is an
// impulse (fast, slowing at its furthest); the return swings back onto the
// static frame, so a loop repeats with no seam.
const BACK: CubicBezier = [0.45, 0, 0.55, 1];
const PUSH: CubicBezier = [0.16, 1, 0.3, 1];
const RETURN: CubicBezier = [0.45, 0, 0.3, 1];
const along = [0, -0.25, 1, -0.1, 0];

const motion: IconMotionFile = {
  parts: {
    line: { pivot: [12, 12] },
  },
  steps: [
    [
      {
        part: "line",
        keyframes: { x: along, y: along },
        times: [0, 0.18, 0.5, 0.85, 1],
        ease: [BACK, PUSH, RETURN, SWING_EASE],
        duration: 0.7,
      },
    ],
  ],
  // At 2 the arrowhead's stroke sits a unit from the right and bottom edges.
  intensity: { min: 0.5, max: 2 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
