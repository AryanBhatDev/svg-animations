import type { CubicBezier } from "@/lib/engine";
import { SWING_EASE } from "@/lib/engine/runtime-constants.generated";
import type { IconMotionFile } from "@/lib/icons/source";

// bike: it pops a wheelie. The bicycle, seen side-on facing right (both
// wheels, frame, saddle and handlebar, one part), is the actor; the ground is
// implied under the wheels. The rider pulls the front up: the whole bike
// tips back 12° on the back wheel's contact with the ground [6, 19.25],
// hangs there for a beat, drops the front wheel back down, bounces a hair off
// it and settles. A turn only, so no stroke changes weight.
//
// Told from car (each wheel is lifted by a bump in turn, the body pitching on
// its springs) and truck (rolls forward and brakes): the bike is one rigid
// frame that rears up on its back wheel, as only a bike does.
//
// Timing: the pull-up is an impulse (quick, slowing to the balance point),
// the hang an in-out drift, the drop an ease-in into the landing, then a
// short bounce and a swing onto the static frame, so a loop pops again with
// no seam.
const POP: CubicBezier = [0.2, 0.8, 0.35, 1];
const HANG: CubicBezier = [0.45, 0, 0.55, 1];
const DROP: CubicBezier = [0.55, 0, 0.9, 0.6];
const BOUNCE: CubicBezier = [0.3, 0.7, 0.4, 1];

const motion: IconMotionFile = {
  parts: {
    bike: { pivot: [6, 19.25] },
  },
  steps: [
    [
      {
        part: "bike",
        keyframes: { rotate: [0, -12, -10, 0, -1.5, 0] },
        times: [0, 0.28, 0.5, 0.7, 0.83, 1],
        ease: [POP, HANG, DROP, BOUNCE, SWING_EASE],
        duration: 0.85,
      },
    ],
  ],
  // At 1.5 (18°) the back wheel's rim (stroke included) is about 0.8 inside
  // the left edge and the handlebar about 6 under the top.
  intensity: { min: 0.5, max: 1.5 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
