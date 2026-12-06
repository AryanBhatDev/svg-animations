import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// wifi: it sends a signal. The three arcs are the actors; the dot (the
// source) is the stage and holds still. The arcs push outward, away from the
// dot, and settle: the inner first, each further arc a beat later and a
// little further, so the swell ripples out as a signal travels. Moving the
// arcs (rather than scaling them) keeps their weight; a uniform scale would
// thicken the outer arc.
//
// Timing: an ease-out push, an in-out return a touch past rest and a settle
// onto the static frame, so a loop repeats with no seam.
const PUSH: CubicBezier = [0.16, 1, 0.3, 1];
const RETURN: CubicBezier = [0.45, 0, 0.55, 1];
const SETTLE: CubicBezier = [0.3, 0.7, 0.3, 1];
const times = [0, 0.3, 0.75, 1];
const ease = [PUSH, RETURN, SETTLE];

const motion: IconMotionFile = {
  parts: {
    inner: { pivot: [12, 14] },
    middle: { pivot: [12, 10] },
    outer: { pivot: [12, 6] },
  },
  steps: [
    [
      { part: "inner", keyframes: { y: [0, -0.6, 0.08, 0] }, times, ease, duration: 0.6 },
      { part: "middle", keyframes: { y: [0, -0.9, 0.12, 0] }, times, ease, duration: 0.6, delay: 0.06 },
      { part: "outer", keyframes: { y: [0, -1.2, 0.15, 0] }, times, ease, duration: 0.6, delay: 0.12 },
    ],
  ],
  intensity: { min: 0.5, max: 2 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
