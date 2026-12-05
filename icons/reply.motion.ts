import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// reply: it answers back. The curve the arrow comes up from is the message
// being answered, the stage, and holds still; the actor is the arrowhead with
// the front of its shaft (one part), which overlaps the shaft's still run.
// The reply is sent back the way it came: the head draws back a hair, then
// shoots out left, back towards the sender, stretching the shaft (the moving
// run slides out of the still one, so the line never breaks), and eases home.
//
// Told apart from undo (the whole hooked arrow swings back along its curve)
// and from forward and send (they go away to the right, or fly off): the
// message stays where it is and only the answer reaches back to the left.
//
// Joins: at rest and at every reach the moving run still overlaps the still
// run (by at least half a unit at intensity 1.25), so no cap shows in the
// line; a translate only, so no stroke changes weight.
//
// Timing: an in-out wind-up, a steep ease-out thrust (an impulse), an in-out
// return a hair past and an ease-out onto the static frame, so a loop repeats
// with no seam.
const WIND: CubicBezier = [0.45, 0, 0.55, 1];
const THRUST: CubicBezier = [0.16, 1, 0.3, 1];
const RETURN: CubicBezier = [0.45, 0, 0.35, 1];
const SETTLE: CubicBezier = [0.3, 0.7, 0.3, 1];

const motion: IconMotionFile = {
  parts: {
    head: { pivot: [4.5, 10.5] },
  },
  steps: [
    [
      {
        part: "head",
        keyframes: { x: [0, 0.4, -2, 0.2, 0] },
        times: [0, 0.2, 0.5, 0.82, 1],
        ease: [WIND, THRUST, RETURN, SETTLE],
        duration: 0.75,
      },
    ],
  ],
  // At 1.25 the head reaches 2.5 left; its run still overlaps the still run
  // by half a unit, and the tip stays well inside the box.
  intensity: { min: 0.5, max: 1.25 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
