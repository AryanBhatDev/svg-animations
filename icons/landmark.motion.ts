import type { CubicBezier } from "@/lib/engine";
import { SWING_EASE } from "@/lib/engine/runtime-constants.generated";
import type { IconMotionFile } from "@/lib/icons/source";

// landmark: a bank stands firm. The roof and its architrave (the beam the
// columns carry) are the actor; the steps and the ground line are the stage
// and hold still. The roof presses down a unit onto its columns and the
// columns take the load: each shortens about its foot on the steps
// ([x, 17.5]) by exactly the unit the beam comes down, so beam and columns
// stay joined. Then the load springs back, a hair past rest, and settles:
// solid, unshaken. The roof only moves; the columns are vertical strokes
// that scale only along their own length (scaleY), so no stroke thickens.
//
// Timing: a quick ease-out press, an in-out spring back a touch past rest
// and a sine settle onto the static frame, 0.6 s, so a loop repeats with no
// seam.
const PRESS: CubicBezier = [0.2, 0.8, 0.35, 1];
const BACK: CubicBezier = [0.45, 0, 0.35, 1];

const times = [0, 0.35, 0.72, 1];
const ease = [PRESS, BACK, SWING_EASE];
// Columns span 6.25 between the beam's and the base's centre lines; the beam
// comes down 1, then 0.15 past rest. A column's ends are tucked a cap radius
// (0.75) inside that span, so its scaled round caps end exactly on the two
// centre lines at any scale (17.5 - 6.25s at the top, where the beam is) and
// never poke out of the beam or the base, at the overshoot or under a spring.
const column = (n: number) => ({
  part: `column-${n}`,
  keyframes: { scaleY: [1, 1 - 1 / 6.25, 1 + 0.15 / 6.25, 1] },
  times,
  ease,
  duration: 0.6,
});

const motion: IconMotionFile = {
  parts: {
    top: { pivot: [12, 11.25] },
    "column-1": { pivot: [6, 17.5] },
    "column-2": { pivot: [10, 17.5] },
    "column-3": { pivot: [14, 17.5] },
    "column-4": { pivot: [18, 17.5] },
  },
  steps: [
    [
      { part: "top", keyframes: { y: [0, 1, -0.15, 0] }, times, ease, duration: 0.6 },
      column(1),
      column(2),
      column(3),
      column(4),
    ],
  ],
  // At 1.75 the columns shorten by 28%, still standing; past that they read
  // as squashed rather than loaded.
  intensity: { min: 0.5, max: 1.75 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
