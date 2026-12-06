import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// x: the cross turns away, a dismissal. The whole cross is the actor; there is
// no stage. It turns a quarter turn clockwise about its centre, [12, 12].
//
// A dismissal is a flick: it leaves quickly and coasts to a stop, so the turn
// is an ease-out. The two strokes are one path, so the cross is exactly
// four-fold symmetric: a quarter turn lands on a frame identical to the static
// art and a loop keeps turning with no seam. A turn never scales, so there is
// no Intensity dial.
const FLICK: CubicBezier = [0.3, 0.1, 0.2, 1];

const motion: IconMotionFile = {
  parts: {
    cross: { pivot: [12, 12], symmetry: 4 },
  },
  steps: [[{ part: "cross", keyframes: { turn: [0, 1 / 4] }, duration: 0.6, ease: FLICK }]],
  seamless: true,
  dials: { intensity: false, loop: true },
};

export default motion;
