import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// image: a landscape with the sun over the hills. The sun is the actor: it
// rises a unit and a half higher above the peak below it, hangs there a moment,
// and sets back down to its place. The frame and the mountains are the stage
// and hold still (they are not parts).
//
// Timing: the sun moves slowly and evenly, as the sun does: both the rise and
// the set are gentle in-outs, with a short hang at the top; the set eases
// onto the static frame, so a loop repeats with no seam.
const RISE: CubicBezier = [0.45, 0, 0.4, 1];
const HANG: CubicBezier = [0.4, 0, 0.6, 1];
const SET: CubicBezier = [0.45, 0, 0.35, 1];

const motion: IconMotionFile = {
  parts: {
    sun: { pivot: [15.5, 9.25] },
  },
  steps: [
    [
      {
        part: "sun",
        keyframes: { y: [0, -1.5, -1.55, 0] },
        times: [0, 0.42, 0.58, 1],
        ease: [RISE, HANG, SET],
        duration: 0.9,
      },
    ],
  ],
  // At 1.5 the sun's stroke rises to within a fifth of a unit of the frame's
  // inner edge.
  intensity: { min: 0.5, max: 1.5 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
