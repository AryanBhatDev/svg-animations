import type { CubicBezier } from "@/lib/engine";
import { SWING_EASE } from "@/lib/engine/runtime-constants.generated";
import type { IconMotionFile } from "@/lib/icons/source";

// minus: the bar is shortened, something taken away. The bar is the actor;
// there is no stage. It squeezes in from both ends towards its centre,
// [12, 12], then springs back out, overshooting a touch before it settles.
//
// Timing: the squeeze is quick and slows at its tightest (an ease-out); the
// spring back carries a little past length and the last leg is an in-out onto
// the static frame, so a loop repeats with no seam. A horizontal scale keeps
// the bar's stroke weight, but it would squash its round caps flat at the
// squeeze (and point them under a spring), so the bar is a middle, its ends
// tucked a cap radius in, that scales about the centre, and two rigid end
// pieces (a cap radius long) that slide in and out with the ends (the bar is
// 14, half 7). The middle's scaled caps always end on the end pieces' inner
// ends, under them, and the ends stay true round caps.
const SQUEEZE: CubicBezier = [0.3, 0.8, 0.4, 1];
const SPRING: CubicBezier = [0.35, 0, 0.25, 1];

const squeeze = [1, 0.6, 1.08, 1];
const track = {
  times: [0, 0.3, 0.65, 1],
  ease: [SQUEEZE, SPRING, SWING_EASE],
  duration: 0.6,
};

const motion: IconMotionFile = {
  parts: {
    bar: { pivot: [12, 12] },
    "end-left": { pivot: [5, 12] },
    "end-right": { pivot: [19, 12] },
  },
  steps: [
    [
      { part: "bar", keyframes: { scaleX: squeeze }, ...track },
      { part: "end-left", keyframes: { x: squeeze.map((s) => 7 * (1 - s)) }, ...track },
      { part: "end-right", keyframes: { x: squeeze.map((s) => -7 * (1 - s)) }, ...track },
    ],
  ],
  // Past 1.5 the squeeze leaves less than half the bar and reads as a dot.
  intensity: { min: 0.5, max: 1.5 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
