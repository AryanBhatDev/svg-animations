import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// fast-forward: it seeks ahead at speed. The two triangles (play's corner
// treatment, smaller) are the actors; there is no stage. They surge forward,
// the way they point, together, the front triangle pulling ahead of the rear
// one so the pair spreads out like something going fast, then they fall back
// together and close up again. Both follow one curve, the front at more
// than twice the rear's reach, so the gap between them only ever opens
// (bar a hair on the settle). They only travel, so no stroke changes weight.
//
// Told from play (one triangle nudges and drifts) and skip-forward (one
// triangle jumps to the bar and holds): two triangles that spread apart as
// they surge. rewind is this mirrored.
//
// Timing: the surge is an impulse, fast off the mark and braking; the fall
// back is an in-out a touch past rest and the last leg eases onto the static
// frame, so a loop repeats with no seam.
const SURGE: CubicBezier = [0.16, 1, 0.3, 1];
const BACK: CubicBezier = [0.45, 0, 0.55, 1];
const SETTLE: CubicBezier = [0.3, 0.7, 0.3, 1];
const times = [0, 0.3, 0.75, 1];
const ease = [SURGE, BACK, SETTLE];

const motion: IconMotionFile = {
  parts: {
    rear: { pivot: [7.6, 12] },
    front: { pivot: [17, 12] },
  },
  steps: [
    [
      { part: "rear", keyframes: { x: [0, 0.75, -0.05, 0] }, times, ease, duration: 0.6 },
      { part: "front", keyframes: { x: [0, 1.75, -0.12, 0] }, times, ease, duration: 0.6 },
    ],
  ],
  // At 1.6 the front tip's stroke reaches 23.9.
  intensity: { min: 0.5, max: 1.6 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
