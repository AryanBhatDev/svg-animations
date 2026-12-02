import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// puzzle: the piece is taken out and clicked back. Two interlocking pieces:
// the left one (with the round tab) is the stage and holds still; the right
// one (with the socket) is the actor. At rest they share one edge (the right
// piece's socket edge lies on the left piece's tab edge, same colour, so it
// reads as one line). The right piece slides out to the right, so the tab
// and the socket show as two nested curves, holds, then is pushed back and
// clicks home: it arrives with speed, jolts a hair past the seam and settles
// onto it. A translate only, so no stroke changes weight.
//
// Timing: the slide out is an in-out; the hold is linear and short; the
// push back is an ease-in (it snaps into place); the click settles onto the
// static frame with an ease-out, so a loop repeats with no seam.
const OUT: CubicBezier = [0.45, 0, 0.25, 1];
const HOLD: CubicBezier = [0, 0, 1, 1];
const SNAP: CubicBezier = [0.6, 0, 0.9, 0.55];
const SETTLE: CubicBezier = [0.2, 0.7, 0.3, 1];

const motion: IconMotionFile = {
  parts: {
    piece: { pivot: [12, 12] },
  },
  steps: [
    [
      {
        part: "piece",
        keyframes: { x: [0, 1.5, 1.4, -0.12, 0] },
        times: [0, 0.36, 0.5, 0.78, 1],
        ease: [OUT, HOLD, SNAP, SETTLE],
        duration: 0.75,
      },
    ],
  ],
  // At 1.75 the pulled-out piece's right edge (stroke included) is about a
  // third of a unit inside the box.
  intensity: { min: 0.5, max: 1.75 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
