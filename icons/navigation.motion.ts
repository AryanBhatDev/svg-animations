import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// navigation: the arrowhead pushes forward along its heading. The arrowhead
// (one part) is the actor; its heading is straight up, the way its tip
// points. It gathers itself back half a unit, drives forward 1.25 past rest,
// eases back with a hair of overshoot and settles on the static frame. A
// translate only, so no stroke changes weight.
//
// Timing: the gather is a short in-out, the push an impulse that slows to its
// furthest point (a sharp ease-out), the return a sine in-out, and the last
// leg eases onto the static frame, so a loop pushes again with no seam.
const GATHER: CubicBezier = [0.45, 0, 0.55, 1];
const PUSH: CubicBezier = [0.16, 1, 0.3, 1];
const RETURN: CubicBezier = [0.45, 0, 0.55, 1];
const SETTLE: CubicBezier = [0.3, 0.6, 0.35, 1];

const motion: IconMotionFile = {
  parts: {
    arrow: { pivot: [12, 12] },
  },
  steps: [
    [
      {
        part: "arrow",
        keyframes: { y: [0, 0.5, -1.25, 0.12, 0] },
        times: [0, 0.2, 0.48, 0.78, 1],
        ease: [GATHER, PUSH, RETURN, SETTLE],
        duration: 0.7,
      },
    ],
  ],
  // At 1.6 the tip's cap (pushed up 2) is still inside the top edge.
  intensity: { min: 0.5, max: 1.6 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
