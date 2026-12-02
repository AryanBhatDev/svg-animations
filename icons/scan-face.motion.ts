import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// scan-face: the face is recognised. The four scan brackets are the actors;
// the face (eyes and smile) is the stage and holds still. The brackets close
// in along their diagonals onto the face, as a camera's frame locks on,
// hold there while it reads, then open back out to rest. The brackets only
// travel, so their strokes keep their weight.
//
// Told from minimize (corners bounce inward and settle) by the lock: the
// close is a quick, braking snap with no overshoot and the brackets hold
// still on the face before a slow release.
//
// Timing: the lock is an impulse (fast in, braking hard); a linear hold; the
// release is an in-out that eases onto the static frame, so a loop repeats
// with no seam.
const LOCK: CubicBezier = [0.2, 0.9, 0.3, 1];
const HOLD: CubicBezier = [0, 0, 1, 1];
const RELEASE: CubicBezier = [0.55, 0, 0.35, 1];
const times = [0, 0.3, 0.55, 1];
const ease = [LOCK, HOLD, RELEASE];
const inward = [0, 1.25, 1.25, 0];
const outward = inward.map((v) => -v);

const motion: IconMotionFile = {
  parts: {
    "top-left": { pivot: [4, 4] },
    "top-right": { pivot: [20, 4] },
    "bottom-right": { pivot: [20, 20] },
    "bottom-left": { pivot: [4, 20] },
  },
  steps: [
    [
      { part: "top-left", keyframes: { x: inward, y: inward }, times, ease, duration: 0.8 },
      { part: "top-right", keyframes: { x: outward, y: inward }, times, ease, duration: 0.8 },
      { part: "bottom-right", keyframes: { x: outward, y: outward }, times, ease, duration: 0.8 },
      { part: "bottom-left", keyframes: { x: inward, y: outward }, times, ease, duration: 0.8 },
    ],
  ],
  // At 1.4 the brackets close in 1.75 units: their inner ends stop a unit and
  // three quarters short of the eyes and the smile.
  intensity: { min: 0.5, max: 1.4 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
