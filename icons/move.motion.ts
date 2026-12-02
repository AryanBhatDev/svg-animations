import type { CubicBezier } from "@/lib/engine";
import { SWING_EASE } from "@/lib/engine/runtime-constants.generated";
import type { IconMotionFile } from "@/lib/icons/source";

// move: it can go any way. The four arrows (each a head and its half of the
// cross) are the actors; there is no stage. They draw in a touch toward the
// centre, then push outward together, each along its own axis the way its
// head points, and come back a hair past rest before settling: the four ways
// the thing can be moved. Each half-shaft runs 2 units past the centre into
// the opposite arm, so the collinear overlap keeps the cross unbroken while
// the arrows part. Translates only, so no stroke changes weight.
//
// Told apart from maximize (corners pushing out along the diagonals, no
// gather): the arrows push along the axes, after a small gather.
//
// Timing: the gather is a short in-out; the push an impulse that slows at its
// widest; the return an in-out with a small overshoot; the last leg settles
// onto the static frame, so a loop pushes again with no seam.
const GATHER: CubicBezier = [0.45, 0, 0.55, 1];
const PUSH: CubicBezier = [0.16, 1, 0.3, 1];
const RETURN: CubicBezier = [0.45, 0, 0.3, 1];

const out = [0, -0.3, 1, -0.12, 0];
const back = out.map((v) => -v);
const times = [0, 0.2, 0.48, 0.8, 1];
const ease = [GATHER, PUSH, RETURN, SWING_EASE];
const track = { times, ease, duration: 0.7 };

const motion: IconMotionFile = {
  parts: {
    up: { pivot: [12, 3.25] },
    right: { pivot: [20.75, 12] },
    down: { pivot: [12, 20.75] },
    left: { pivot: [3.25, 12] },
  },
  steps: [
    [
      { part: "up", keyframes: { y: back }, ...track },
      { part: "right", keyframes: { x: out }, ...track },
      { part: "down", keyframes: { y: out }, ...track },
      { part: "left", keyframes: { x: back }, ...track },
    ],
  ],
  // At 2 each tip's cap (pushed out 2) stops half a unit inside the box, and
  // the half-shafts still overlap by 2 across the centre.
  intensity: { min: 0.5, max: 2 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
