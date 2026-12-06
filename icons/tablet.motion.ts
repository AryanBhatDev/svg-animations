import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// tablet: it is turned to landscape. The whole tablet (body and home bar, one
// part) is the actor; it turns a quarter clockwise about its centre onto its
// side, holds there a beat as a turned tablet would, and turns back upright.
// That is the gesture a tablet is known for (its screen follows the turn), and
// it is not smartphone's buzz. The tablet's rounded body fits inside the box
// at every angle of the turn. Rotation only, so no stroke changes weight.
//
// Timing: an in-out quarter turn with a little overshoot into landscape, a
// short hold, and an in-out turn back that eases onto the static frame, so a
// loop turns again with no seam. A quarter turn does not grow or shrink, so
// there is no intensity dial.
const TURN: CubicBezier = [0.45, 0, 0.3, 1.15];
const HOLD: CubicBezier = [0, 0, 1, 1];
const BACK: CubicBezier = [0.45, 0, 0.3, 1];

const motion: IconMotionFile = {
  parts: {
    tablet: { pivot: [12, 12] },
  },
  steps: [
    [
      {
        part: "tablet",
        keyframes: { rotate: [0, 90, 90, 0] },
        times: [0, 0.4, 0.55, 1],
        ease: [TURN, HOLD, BACK],
        duration: 0.9,
      },
    ],
  ],
  seamless: true,
  dials: { intensity: false, loop: true },
};

export default motion;
