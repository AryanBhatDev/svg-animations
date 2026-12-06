import type { CubicBezier } from "@/lib/engine";
import { SWING_EASE } from "@/lib/engine/runtime-constants.generated";
import type { IconMotionFile } from "@/lib/icons/source";

// pause: a held breath. The two bars are the actors; there is no stage. They
// draw in towards each other together, hold there a beat, then spring back
// apart, carrying a hair past rest before they settle. They only travel, so
// their strokes keep their weight.
//
// Timing: the squeeze is quick and slows as the bars close (an ease-out), the
// hold is the breath kept in, the release springs out with a soft overshoot
// and the last leg is an in-out onto the static frame, so a loop repeats with
// no seam.
const SQUEEZE: CubicBezier = [0.3, 0.8, 0.4, 1];
const RELEASE: CubicBezier = [0.35, 0, 0.25, 1];
const times = [0, 0.3, 0.45, 0.75, 1];
const ease = [SQUEEZE, SWING_EASE, RELEASE, SWING_EASE];

const motion: IconMotionFile = {
  parts: {
    left: { pivot: [8, 12] },
    right: { pivot: [16, 12] },
  },
  steps: [
    [
      { part: "left", keyframes: { x: [0, 0.75, 0.75, -0.2, 0] }, times, ease, duration: 0.7 },
      { part: "right", keyframes: { x: [0, -0.75, -0.75, 0.2, 0] }, times, ease, duration: 0.7 },
    ],
  ],
  // At 1.5 the bars' strokes come within a quarter unit of each other; further
  // and they would touch.
  intensity: { min: 0.5, max: 1.5 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
