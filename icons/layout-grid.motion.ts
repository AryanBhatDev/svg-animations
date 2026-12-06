import type { CubicBezier } from "@/lib/engine";
import { SWING_EASE } from "@/lib/engine/runtime-constants.generated";
import type { IconMotionFile } from "@/lib/icons/source";

// layout-grid: the layout opens up. The four tiles are the actors; there is no
// stage. Each pulls three quarters of a unit out from the centre along its own
// diagonal, then they close back up together, gathering a hair past rest
// before they settle. The tiles only travel, so their strokes keep their
// weight.
//
// Timing: the pull is an ease-out (quick, then slowing at its widest); the
// close is an in-out with a small overshoot towards the centre and the last
// leg eases onto the static frame, so a loop repeats with no seam.
const PULL: CubicBezier = [0.25, 0.8, 0.4, 1];
const CLOSE: CubicBezier = [0.45, 0, 0.3, 1];
const times = [0, 0.4, 0.75, 1];
const ease = [PULL, CLOSE, SWING_EASE];
const out = [0, 0.75, -0.15, 0];
const back = out.map((v) => -v);

const motion: IconMotionFile = {
  parts: {
    "top-left": { pivot: [7.25, 7.25] },
    "top-right": { pivot: [16.75, 7.25] },
    "bottom-right": { pivot: [16.75, 16.75] },
    "bottom-left": { pivot: [7.25, 16.75] },
  },
  steps: [
    [
      { part: "top-left", keyframes: { x: back, y: back }, times, ease, duration: 0.65 },
      { part: "top-right", keyframes: { x: out, y: back }, times, ease, duration: 0.65 },
      { part: "bottom-right", keyframes: { x: out, y: out }, times, ease, duration: 0.65 },
      { part: "bottom-left", keyframes: { x: back, y: out }, times, ease, duration: 0.65 },
    ],
  ],
  // At 2 the tiles' outer strokes sit 1.75 from the box edge; their gather
  // still leaves a 2.4 gap between them.
  intensity: { min: 0.5, max: 2 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
