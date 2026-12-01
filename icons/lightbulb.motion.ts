import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// lightbulb: it lights up as the idea lands. The bulb (glass and base) is the
// stage and holds still; the three short rays around its crown are the
// actors (one part each). The idea arriving is the bulb flashing on: the rays
// flare straight out from the glass's centre [12, 10.25], each along its own
// line, and ease back. A scale pop of the bulb would thicken its outline, so
// the light's flare says it instead. Translates only, so no stroke changes
// weight.
//
// Timing: the flare is an impulse (a sharp ease-out), the return a sine
// in-out that dips a hair toward the glass, and the last leg eases onto the
// static frame, so a loop flashes again with no seam.
const FLARE: CubicBezier = [0.16, 1, 0.3, 1];
const RETURN: CubicBezier = [0.45, 0, 0.55, 1];
const SETTLE: CubicBezier = [0.3, 0.6, 0.35, 1];
const times = [0, 0.3, 0.72, 1];
const ease = [FLARE, RETURN, SETTLE];
const D = 1; // how far the top ray flares; the diagonal ones move as far along their lines
const DIAG = D / Math.SQRT2;
const out = (v: number) => [0, v, -v * 0.12, 0];

const motion: IconMotionFile = {
  parts: {
    "ray-left": { pivot: [12, 10.25] },
    "ray-top": { pivot: [12, 10.25] },
    "ray-right": { pivot: [12, 10.25] },
  },
  steps: [
    [
      { part: "ray-left", keyframes: { x: out(-DIAG), y: out(-DIAG) }, times, ease, duration: 0.6 },
      { part: "ray-top", keyframes: { y: out(-D) }, times, ease, duration: 0.6 },
      { part: "ray-right", keyframes: { x: out(DIAG), y: out(-DIAG) }, times, ease, duration: 0.6 },
    ],
  ],
  // At 1.5 the top ray's cap just stays inside the top edge.
  intensity: { min: 0.5, max: 1.5 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
