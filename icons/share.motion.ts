import type { CubicBezier } from "@/lib/engine";
import { SWING_EASE } from "@/lib/engine/runtime-constants.generated";
import type { IconMotionFile } from "@/lib/icons/source";

// share: the hub passes it on. The two outer nodes are the actors: each is
// pushed a unit outwards along its spoke, away from the hub, then settles
// back with a small give past rest. The hub is the stage and holds still. The
// spokes stay attached at both ends: each grows from its hub end by exactly
// the node's travel (scale about the hub end, 1 + travel / spoke length, the
// spoke being 7.7 long), so the network never breaks apart.
//
// Direction: the spokes run along (0.87, ∓0.49) from the hub, so a unit of
// travel is x 0.87, y ∓0.49.
//
// Timing: the push is an impulse, fast off the hub and slowing at its
// furthest; the settle swings back through rest by 0.15 and eases into the
// static frame, so a loop repeats with no seam.
const PUSH: CubicBezier = [0.2, 0.9, 0.3, 1];
const node = (sign: 1 | -1) => ({
  keyframes: { x: [0, 0.87, -0.13, 0], y: [0, 0.49 * sign, -0.075 * sign, 0] },
  times: [0, 0.35, 0.7, 1],
  ease: [PUSH, SWING_EASE, SWING_EASE],
  duration: 0.65,
});
const spoke = {
  keyframes: { scale: [1, 1.13, 0.98, 1] },
  times: [0, 0.35, 0.7, 1],
  ease: [PUSH, SWING_EASE, SWING_EASE],
  duration: 0.65,
};

const motion: IconMotionFile = {
  parts: {
    top: { pivot: [17.5, 5.5] },
    bottom: { pivot: [17.5, 18.5] },
    "top-spoke": { pivot: [8.4, 10.65] },
    "bottom-spoke": { pivot: [8.4, 13.35] },
  },
  steps: [
    [
      { part: "top", ...node(-1) },
      { part: "bottom", ...node(1) },
      { part: "top-spoke", ...spoke },
      { part: "bottom-spoke", ...spoke },
    ],
  ],
  // Past 1.5 the spokes' stretch visibly thickens their stroke.
  intensity: { min: 0.5, max: 1.5 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
