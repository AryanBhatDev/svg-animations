import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// store: the awning catches the wind. The awning (its canopy and scalloped
// valance, one part) is the actor; the shop's walls and door are the stage and
// hold still. A gust drops the awning a unit, it springs back up a little past
// rest, dips once more, smaller, and settles. The walls start just under the
// scallops, so the awning slides over them and never opens a gap. A translate
// only, so no stroke changes weight.
//
// Timing: an ease-out drop (the gust pushes, then the cloth catches), an
// in-out spring back, a smaller dip and a settle onto the static frame, so a
// loop repeats with no seam.
const GUST: CubicBezier = [0.25, 0.6, 0.35, 1];
const SPRING: CubicBezier = [0.45, 0, 0.35, 1];
const SETTLE: CubicBezier = [0.3, 0.7, 0.3, 1];

const motion: IconMotionFile = {
  parts: {
    awning: { pivot: [12, 3.75] },
  },
  steps: [
    [
      {
        part: "awning",
        keyframes: { y: [0, 1, -0.3, 0.12, 0] },
        times: [0, 0.3, 0.62, 0.84, 1],
        ease: [GUST, SPRING, SPRING, SETTLE],
        duration: 0.75,
      },
    ],
  ],
  // At 1.5 the scallops drop 1.5, still well above the door, and the canopy's
  // top rises less than half a unit.
  intensity: { min: 0.5, max: 1.5 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
