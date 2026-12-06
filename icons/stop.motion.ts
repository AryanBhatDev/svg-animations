import type { CubicBezier } from "@/lib/engine";
import { SWING_EASE } from "@/lib/engine/runtime-constants.generated";
import type { IconMotionFile } from "@/lib/icons/source";

// stop: it is pressed, and everything stops. The square is the actor; there
// is no stage. It presses in, smaller, springs back out, takes one small
// rebound press and comes to rest.
//
// The square is drawn as four corners (each a rounded corner with half of
// either side), and each corner travels diagonally towards the centre. Their
// half-sides are collinear, so as they close in they overlap rather than
// part, and the square shrinks with its corner radius and stroke weight
// intact (a scale would thin the stroke). The corners never travel outward
// past rest, where their round caps would part and pinch the sides.
//
// Timing: the press is quick and slows as it bottoms out (an ease-out), the
// spring back is an in-out, the rebound is smaller and shorter, and the last
// leg eases onto the static frame, so a loop repeats with no seam.
const PRESS: CubicBezier = [0.3, 0.8, 0.4, 1];
const SPRING: CubicBezier = [0.45, 0, 0.35, 1];
const d = [0, 0.8, 0, 0.2, 0];
const times = [0, 0.28, 0.62, 0.8, 1];
const ease = [PRESS, SPRING, SWING_EASE, SWING_EASE];
const corner = (sx: 1 | -1, sy: 1 | -1) => ({
  keyframes: { x: d.map((v) => v * sx), y: d.map((v) => v * sy) },
  times,
  ease,
  duration: 0.6,
});

const motion: IconMotionFile = {
  parts: {
    "top-left": { pivot: [5.75, 5.75] },
    "top-right": { pivot: [18.25, 5.75] },
    "bottom-right": { pivot: [18.25, 18.25] },
    "bottom-left": { pivot: [5.75, 18.25] },
  },
  steps: [
    [
      { part: "top-left", ...corner(1, 1) },
      { part: "top-right", ...corner(-1, 1) },
      { part: "bottom-right", ...corner(-1, -1) },
      { part: "bottom-left", ...corner(1, -1) },
    ],
  ],
  // At 2 the square is pressed 3.2 units narrower; the half-sides still overlap.
  intensity: { min: 0.5, max: 2 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
