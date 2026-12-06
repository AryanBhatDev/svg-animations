import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// unlock: the padlock springs open. The shackle is the actor; the body and
// keyhole are the stage and hold still (they are not parts). The shackle is
// already free on its right side (the open lock); released, it springs up a
// little in its left hole and swings further open on that leg, turning about
// the leg's foot, then drops back and settles into its open rest. The lift
// is kept within the leg's round cap, so the leg never visibly leaves the
// body's top edge.
//
// Timing: the spring is an impulse (fast up, slowing); the swing peaks a
// beat after the lift (the turn trails the spring); the drop swings back a
// hair past rest, and the last leg eases onto the static frame, so a loop
// repeats with no seam.
const SPRING: CubicBezier = [0.2, 0.8, 0.35, 1];
const SWING: CubicBezier = [0.4, 0, 0.6, 1];
const DROP: CubicBezier = [0.5, 0, 0.6, 1];
const SETTLE: CubicBezier = [0.3, 0.7, 0.3, 1];

const motion: IconMotionFile = {
  parts: {
    shackle: { pivot: [8, 11] },
  },
  steps: [
    [
      {
        part: "shackle",
        keyframes: { y: [0, -0.75, -0.6, 0.1, 0], rotate: [0, -9, -14, 2, 0] },
        times: [0, 0.3, 0.55, 0.82, 1],
        ease: [SPRING, SWING, DROP, SETTLE],
        duration: 0.8,
      },
    ],
  ],
  // At 1.5 the shackle swings 21° open and its crown (stroke included) stays
  // over a unit inside the top of the box.
  intensity: { min: 0.5, max: 1.5 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
