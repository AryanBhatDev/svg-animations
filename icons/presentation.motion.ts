import type { CubicBezier } from "@/lib/engine";
import { SWING_EASE } from "@/lib/engine/runtime-constants.generated";
import type { IconMotionFile } from "@/lib/icons/source";

// presentation: the board is set on its stand. The board (its top rail,
// frame and the chart on it, one part) is the actor; the two legs are the
// stand and only react. The board lowers 1 onto the stand, comes back up a
// little past its place and settles. The legs stay joined to the board's
// bottom edge [12, 15.75] with their feet on the floor (y 20.25): as the
// board comes down they splay, each turning about its top while the top
// follows the board (rotation = acos((4.5 - d) / (4.5√2)) - 45°, so the feet
// slide outward along the floor). Translates and rotations only, so no
// stroke changes weight.
//
// Timing: an ease-out set-down (the weight lands), an in-out rise a hair past
// rest and a sine settle onto the static frame, 0.75 s, so a loop repeats
// with no seam.
const SET: CubicBezier = [0.25, 0.7, 0.35, 1];
const BACK: CubicBezier = [0.45, 0, 0.35, 1];

const times = [0, 0.38, 0.72, 0.88, 1];
const ease = [SET, BACK, SWING_EASE, SWING_EASE];
const drop = [0, 1, -0.2, 0.06, 0];
const splay = [0, 11.63, -2.61, 0.76, 0];

const motion: IconMotionFile = {
  parts: {
    board: { pivot: [12, 9.75] },
    "leg-1": { pivot: [12, 15.75] },
    "leg-2": { pivot: [12, 15.75] },
  },
  steps: [
    [
      { part: "board", keyframes: { y: drop }, times, ease, duration: 0.75 },
      { part: "leg-1", keyframes: { y: drop, rotate: splay }, times, ease, duration: 0.75 },
      { part: "leg-2", keyframes: { y: drop, rotate: splay.map((a) => -a || 0) }, times, ease, duration: 0.75 },
    ],
  ],
  // At 1.5 the board comes down 1.5 and the legs splay 17.4° (the exact angle
  // is 16.9°, so the feet stay within a tenth of the floor); the feet stay
  // well inside the box.
  intensity: { min: 0.5, max: 1.5 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
