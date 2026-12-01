import type { CubicBezier } from "@/lib/engine";
import { SWING_EASE } from "@/lib/engine/runtime-constants.generated";
import type { IconMotionFile } from "@/lib/icons/source";

// maximize: the view grows. The four corners are the actors; there is no
// stage. Each pushes a unit outwards along its own diagonal, as a window
// stretching to fill the screen, then they draw back in a hair past rest and
// settle. The corners only travel, so their strokes keep their weight.
//
// Timing: the push is an impulse (quick, slowing at its widest); the return
// is an in-out with a small overshoot and the last leg eases onto the static
// frame, so a loop repeats with no seam. minimize is the same motion inwards.
const PUSH: CubicBezier = [0.2, 0.85, 0.3, 1];
const RETURN: CubicBezier = [0.45, 0, 0.3, 1];
const times = [0, 0.4, 0.78, 1];
const ease = [PUSH, RETURN, SWING_EASE];
const out = [0, 1, -0.15, 0];
const back = out.map((v) => -v);

const motion: IconMotionFile = {
  parts: {
    "top-left": { pivot: [4, 4] },
    "top-right": { pivot: [20, 4] },
    "bottom-right": { pivot: [20, 20] },
    "bottom-left": { pivot: [4, 20] },
  },
  steps: [
    [
      { part: "top-left", keyframes: { x: back, y: back }, times, ease, duration: 0.65 },
      { part: "top-right", keyframes: { x: out, y: back }, times, ease, duration: 0.65 },
      { part: "bottom-right", keyframes: { x: out, y: out }, times, ease, duration: 0.65 },
      { part: "bottom-left", keyframes: { x: back, y: out }, times, ease, duration: 0.65 },
    ],
  ],
  // At 2 the corners' outer strokes reach 1.25 from the box edge.
  intensity: { min: 0.5, max: 2 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
