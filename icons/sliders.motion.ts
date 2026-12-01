import type { CubicBezier } from "@/lib/engine";
import { SWING_EASE } from "@/lib/engine/runtime-constants.generated";
import type { IconMotionFile } from "@/lib/icons/source";

// sliders: the settings are adjusted. The three knobs are the actors; the
// tracks are the stage and hold still. The outer knobs glide two and a half
// units up their tracks while the middle one glides down its own, the way a
// hand rebalances a mixing desk, hold a beat, then glide back, a hair past
// rest, and settle. The knobs only travel along their tracks, so they never
// leave them and their strokes keep their weight.
//
// Timing: a slid fader starts and stops under the hand, so the glide out is
// an in-out; the held beat lets the new setting read; the glide back is an
// in-out with a small overshoot and the last leg eases onto the static frame,
// so a loop repeats with no seam.
const GLIDE: CubicBezier = [0.45, 0, 0.25, 1];
const times = [0, 0.38, 0.5, 0.85, 1];
const ease = [GLIDE, SWING_EASE, GLIDE, SWING_EASE];
const up = [0, -2.5, -2.55, 0.15, 0];
const down = up.map((v) => -v);

const motion: IconMotionFile = {
  parts: {
    left: { pivot: [5, 14] },
    middle: { pivot: [12, 8.5] },
    right: { pivot: [19, 15.5] },
  },
  steps: [
    [
      { part: "left", keyframes: { y: up }, times, ease, duration: 0.85 },
      { part: "middle", keyframes: { y: down }, times, ease, duration: 0.85 },
      { part: "right", keyframes: { y: up }, times, ease, duration: 0.85 },
    ],
  ],
  // At 2 the knobs travel about five units and stay well inside their tracks
  // (y 4 to 20): left reaches 8.9, middle 13.6, right 10.4.
  intensity: { min: 0.5, max: 2 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
