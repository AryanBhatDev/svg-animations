import type { CubicBezier } from "@/lib/engine";
import { SWING_EASE } from "@/lib/engine/runtime-constants.generated";
import type { IconMotionFile } from "@/lib/icons/source";

// plane: it climbs. The airliner, seen side-on facing right (fuselage, tail
// fin and both wings, one part), is the actor; the sky is implied. It pitches
// its nose up 8° and rises along that heading, levels off at the top of the
// climb, then glides back down to its spot with its nose a touch low and
// levels out on the static frame. It pitches about the middle of the
// fuselage [12, 12.5], the way a plane turns about its centre of gravity.
// A turn and a translate, so no stroke changes weight.
//
// Told from send (the paper plane is thrown along its 45° heading without
// turning): this plane changes attitude, nose up into the climb and nose
// down on the glide, as a powered plane does.
//
// Timing: the pull-up is an in-out (an aircraft eases into a climb), the
// level-off a short ease-out at the top, the glide a long in-out, and the
// last leg swings level onto the static frame, so a loop climbs again with
// no seam.
const PULL_UP: CubicBezier = [0.45, 0, 0.55, 1];
const LEVEL: CubicBezier = [0.2, 0.6, 0.35, 1];
const GLIDE: CubicBezier = [0.45, 0, 0.5, 1];
const times = [0, 0.32, 0.5, 0.82, 1];
const ease = [PULL_UP, LEVEL, GLIDE, SWING_EASE];

const motion: IconMotionFile = {
  parts: {
    plane: { pivot: [12, 12.5] },
  },
  steps: [
    [
      {
        part: "plane",
        keyframes: { x: [0, 0.6, 0.75, 0.15, 0], y: [0, -1.5, -2, -0.3, 0], rotate: [0, -8, -2, 1.5, 0] },
        times,
        ease,
        duration: 0.9,
      },
    ],
  ],
  // At 1.5 the tail fin's tip (stroke included) is 3 under the top edge and
  // the nose stays well inside the right edge.
  intensity: { min: 0.5, max: 1.5 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
