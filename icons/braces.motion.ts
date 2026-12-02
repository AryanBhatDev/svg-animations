import type { CubicBezier } from "@/lib/engine";
import { SWING_EASE } from "@/lib/engine/runtime-constants.generated";
import type { IconMotionFile } from "@/lib/icons/source";

// braces: a block is closed. The two curly braces are the actors; there is no
// stage. They squeeze in toward each other, each almost a unit along the line,
// the way braces close round what they hold, then spring back out a hair past
// rest and settle. It is code's spread turned inside out: code's brackets open
// outwards, the braces press inwards. A translate only, so no stroke changes
// weight.
//
// Timing: the squeeze is an impulse (fast, slowing as it closes); the spring
// back is a sine in-out with a small overshoot and the last leg eases onto the
// static frame, so a loop repeats with no seam. Both braces share the keys.
const SQUEEZE: CubicBezier = [0.2, 0.85, 0.3, 1];

const squeeze = (dir: 1 | -1) => ({
  keyframes: { x: [0, 0.9 * dir, -0.2 * dir, 0] },
  times: [0, 0.35, 0.75, 1],
  ease: [SQUEEZE, SWING_EASE, SWING_EASE],
  duration: 0.6,
});

const motion: IconMotionFile = {
  parts: {
    left: { pivot: [3.75, 12] },
    right: { pivot: [20.25, 12] },
  },
  steps: [
    [
      { part: "left", ...squeeze(1) },
      { part: "right", ...squeeze(-1) },
    ],
  ],
  // At 2 the braces close to 3 units apart (their ends' strokes 1.5 apart) and
  // spring out 0.4, their points (stroke included) 2.6 inside the box.
  intensity: { min: 0.5, max: 2 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
