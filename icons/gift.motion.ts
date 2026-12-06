import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// gift: the lid hops. The lid (with its ribbon and bow, one part) is the
// actor; the box with its ribbon is the stage and holds still. The box has a
// top edge of its own under the lid's bottom edge (same-colour overlap is
// invisible), so the box stays closed while the lid is up. The lid hops
// straight up off the box, falls back onto it and gives one small bounce.
// A translate only, so no stroke changes weight.
//
// Timing: the hop leaves fast and slows to its top (an ease-out), the fall
// gathers speed into the landing (an ease-in), the bounce is small and the
// last leg eases onto the static frame, so a loop hops again with no seam.
const HOP: CubicBezier = [0.2, 0.8, 0.35, 1];
const FALL: CubicBezier = [0.55, 0, 0.85, 0.4];
const BOUNCE: CubicBezier = [0.2, 0.7, 0.4, 1];
const SETTLE: CubicBezier = [0.5, 0, 0.4, 1];

const motion: IconMotionFile = {
  parts: {
    lid: { pivot: [12, 11.25] },
  },
  steps: [
    [
      {
        part: "lid",
        keyframes: { y: [0, -2, 0, -0.35, 0] },
        times: [0, 0.34, 0.62, 0.8, 1],
        ease: [HOP, FALL, BOUNCE, SETTLE],
        duration: 0.7,
      },
    ],
  ],
  // At 1.5 the bow's top (stroke included) is still over a unit inside the
  // top edge.
  intensity: { min: 0.5, max: 1.5 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
