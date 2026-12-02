import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// cpu: it works. The twelve pins (one part per side, three pins each) are the
// actors; the chip and its die are the stage and hold still. All four sides
// pulse outward together, a little over half a unit, as if the chip pushed a
// beat of current out through its legs, then draw back in a hair past rest
// and settle. Each pin's inner end runs a quarter unit under the chip's edge
// (its round cap hidden in the edge's stroke), so the pin slides out of the
// edge without a gap ever opening: it reads as the pins lengthening. A
// translate only, so no stroke changes weight.
//
// Timing: an impulse out (the pulse), an in-out back that passes rest and a
// settle onto the static frame, so a loop pulses again with no seam.
const PULSE: CubicBezier = [0.16, 1, 0.3, 1];
const BACK: CubicBezier = [0.45, 0, 0.35, 1];
const SETTLE: CubicBezier = [0.3, 0.7, 0.3, 1];

const d = [0, 0.6, -0.1, 0];
const times = [0, 0.3, 0.7, 1];
const ease = [PULSE, BACK, SETTLE];
const pulse = (part: string, axis: "x" | "y", dir: 1 | -1) => ({
  part,
  keyframes: { [axis]: d.map((v) => v * dir) },
  times,
  ease,
  duration: 0.55,
});

const motion: IconMotionFile = {
  parts: {
    "pins-top": { pivot: [12, 5] },
    "pins-right": { pivot: [19, 12] },
    "pins-bottom": { pivot: [12, 19] },
    "pins-left": { pivot: [5, 12] },
  },
  steps: [
    [
      pulse("pins-top", "y", -1),
      pulse("pins-right", "x", 1),
      pulse("pins-bottom", "y", 1),
      pulse("pins-left", "x", -1),
    ],
  ],
  // At 1.6 the pins slide out 0.96: their inner caps still reach into the
  // chip's edge stroke (no gap), their outer caps (stroke included) stay 1
  // inside the box, and the 0.16 draw-back keeps the inner caps inside the
  // edge stroke.
  intensity: { min: 0.5, max: 1.6 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
