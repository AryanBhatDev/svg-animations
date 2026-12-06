import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// list-ordered: the steps are taken in order. The three rows' lines are the
// actors; the numbers are the stage and hold still (a number belongs to the
// place, not the item). Each row steps a unit forward, away from its number,
// and springs back, top to bottom a beat apart: one, two, three, the order
// the list is read in. They only travel, so the strokes keep their weight.
//
// Told apart from list (its top two rows trade places, the one move it owns)
// and align-left (lines drift together and land flush at the same moment):
// here each row steps on its own, in sequence.
//
// Timing: each step is an impulse forward, an in-out spring back a hair
// past rest and an ease-out settle onto the static frame; the last row lands
// last, so a loop repeats with no seam.
const STEP: CubicBezier = [0.2, 0.7, 0.4, 1];
const SPRING: CubicBezier = [0.45, 0, 0.35, 1];
const SETTLE: CubicBezier = [0.3, 0.7, 0.3, 1];
const step = (part: string, delay: number) => ({
  part,
  keyframes: { x: [0, 1, -0.12, 0] },
  times: [0, 0.35, 0.75, 1],
  ease: [STEP, SPRING, SETTLE],
  duration: 0.45,
  delay,
});

const motion: IconMotionFile = {
  parts: {
    "row-1": { pivot: [10.25, 6.5] },
    "row-2": { pivot: [10.25, 12] },
    "row-3": { pivot: [10.25, 17.5] },
  },
  steps: [[step("row-1", 0), step("row-2", 0.12), step("row-3", 0.24)]],
  // At 2 a row steps 2: its right cap reaches 23, 1 inside the box; its
  // spring back (0.24) keeps it well clear of its number.
  intensity: { min: 0.5, max: 2 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
