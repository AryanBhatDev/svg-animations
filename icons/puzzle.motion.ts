import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// puzzle: a piece is slid in and clicks home. Two jigsaw pieces, each with
// an outer necked knob (the left piece's on top, the right piece's
// underneath), interlock along the middle edge: the left piece's rounded
// tongue sits in the right piece's socket. The left piece is the stage and
// holds still; the right piece is the actor. It slides out along the
// tongue's axis (straight right), holds, then is pushed back in straight
// on, the socket closing round the tongue, and clicks home with a tiny
// rebound.
//
// The middle tongue has no neck (straight sides, a round end), so a slide
// along its axis never carries one outline across the other: the socket's
// sides run along the tongue's sides, and its round end stays clear of the
// tongue's. Translate only, so no stroke changes weight.
//
// Timing: an ease-out pull, a hold, an ease-in push (gathering speed into
// the click), a small rebound and an ease-out settle onto the static frame,
// so a loop repeats with no seam. 0.8 s.
const PULL: CubicBezier = [0.25, 0.6, 0.35, 1];
const HOLD: CubicBezier = [0.45, 0, 0.55, 1];
const PUSH: CubicBezier = [0.55, 0, 0.9, 0.6];
const REBOUND: CubicBezier = [0.2, 0.7, 0.4, 1];
const SETTLE: CubicBezier = [0.45, 0, 0.35, 1];

const motion: IconMotionFile = {
  parts: {
    piece: { pivot: [12, 12] },
  },
  steps: [
    [
      {
        part: "piece",
        keyframes: { x: [0, 1.75, 1.75, 0, 0.12, 0] },
        times: [0, 0.3, 0.46, 0.72, 0.84, 1],
        ease: [PULL, HOLD, PUSH, REBOUND, SETTLE],
        duration: 0.8,
      },
    ],
  ],
  // At 1.5 it slides 2.6: its right edge (stroke included) stays .35 inside
  // the box.
  intensity: { min: 0.5, max: 1.5 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
