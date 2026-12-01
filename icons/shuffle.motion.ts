import type { CubicBezier } from "@/lib/engine";
import { SWING_EASE } from "@/lib/engine/runtime-constants.generated";
import type { IconMotionFile } from "@/lib/icons/source";

// shuffle: the order crosses over. The two crossing arrows are the actors;
// there is no stage. At the same moment each travels along its own path, the
// way it points (the rising arrow up and to the right, the falling one down
// and to the right), so the crossing slides through and the two pass each
// other, then both come back to rest. Each gathers first (a small move
// against its heading), darts, and coasts home: arrow-up-down's travel along
// each arrow's own diagonal, (16.5, ∓10.5) normalised.
//
// A true swap would mirror each arrow onto the other, which needs a scaleY
// through 0 and would thin the strokes; travel keeps their weight.
//
// Timing: the gather is a gentle in-out; the dart is an impulse, fast off the
// mark and slowing at its furthest; the return is an in-out onto the static
// frame, so a loop repeats with no seam.
const DART: CubicBezier = [0.2, 0.9, 0.3, 1];
const UX = 0.844;
const UY = 0.537;
const d = [0, -0.3, 1.5, 0];
const times = [0, 0.25, 0.55, 1];
const ease = [SWING_EASE, DART, SWING_EASE];

const motion: IconMotionFile = {
  parts: {
    rising: { pivot: [12, 12] },
    falling: { pivot: [12, 12] },
  },
  steps: [
    [
      {
        part: "rising",
        keyframes: { x: d.map((v) => v * UX), y: d.map((v) => -v * UY) },
        times,
        ease,
        duration: 0.7,
      },
      {
        part: "falling",
        keyframes: { x: d.map((v) => v * UX), y: d.map((v) => v * UY) },
        times,
        ease,
        duration: 0.7,
      },
    ],
  ],
  // At 2 the heads' tips reach 23.3 across and 1.4 from the top and bottom.
  intensity: { min: 0.5, max: 2 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
