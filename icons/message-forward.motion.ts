import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// message-forward: it sends a message on. The arrow (head, shaft and the
// curve it comes up from, one part; reply mirrored) is the actor; there is no
// stage. It is thrown forward like a cast: hinged at the foot of its curve,
// [4.5, 17.75], where the message comes from, it draws back a little (the
// head tips up and back), then flicks clockwise so the head pitches forward
// and down the way it points, swings home a hair past and settles. The
// pivot at the foot and the wind-up make it a send, not reply's or redo's
// swing about the curve's centre.
//
// Timing: an in-out wind-up, an impulse flick (fast off the mark, slowing at
// its furthest point), an in-out return and a settle onto the static frame,
// so a loop repeats with no seam.
const WIND: CubicBezier = [0.45, 0, 0.55, 1];
const FLICK: CubicBezier = [0.2, 0.85, 0.3, 1];
const SETTLE: CubicBezier = [0.3, 0.7, 0.3, 1];

const motion: IconMotionFile = {
  parts: {
    arrow: { pivot: [4.5, 17.75] },
  },
  steps: [
    [
      {
        part: "arrow",
        keyframes: { rotate: [0, -3, 10, -1.5, 0] },
        times: [0, 0.2, 0.48, 0.8, 1],
        ease: [WIND, FLICK, WIND, SETTLE],
        duration: 0.75,
      },
    ],
  ],
  // At 1.5 (15°) the head's tip (stroke included) stays over a unit inside
  // the box's right side.
  intensity: { min: 0.5, max: 1.5 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
