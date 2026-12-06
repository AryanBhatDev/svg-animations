import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// archive: the box is opened and closed. The lid is the actor; the box (its
// sides, bottom and label handle) is the stage and holds still. The lid lifts
// straight up off the box, drops back onto it and gives one small bounce, as
// a storage box's lid is set back down. A translate only, so no stroke
// changes weight.
//
// Timing: the lift leaves fast and slows to its top (an ease-out), the drop
// gathers speed into the landing (an ease-in), the bounce is small and the
// last leg eases onto the static frame, so a loop lifts again with no seam.
const LIFT: CubicBezier = [0.2, 0.8, 0.35, 1];
const DROP: CubicBezier = [0.55, 0, 0.85, 0.4];
const BOUNCE: CubicBezier = [0.2, 0.7, 0.4, 1];
const SETTLE: CubicBezier = [0.5, 0, 0.4, 1];

const motion: IconMotionFile = {
  parts: {
    lid: { pivot: [12, 8.25] },
  },
  steps: [
    [
      {
        part: "lid",
        keyframes: { y: [0, -1.75, 0, -0.3, 0] },
        times: [0, 0.34, 0.62, 0.8, 1],
        ease: [LIFT, DROP, BOUNCE, SETTLE],
        duration: 0.7,
      },
    ],
  ],
  // At 1.5 the lid lifts 2.6: its top (stroke included) is still about 0.9
  // inside the top edge.
  intensity: { min: 0.5, max: 1.5 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
