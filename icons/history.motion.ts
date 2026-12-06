import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// history: time runs back. The minute hand is the actor; the arrow around the
// face and the hour hand are the stage and hold still. The hand winds back one
// full turn counter-clockwise, the way the arrow points, about the face's
// centre ([12, 12]), and comes round again to where it started: an hour
// rewound.
//
// Told apart from clock (a forward, driven sweep) and timer (forward ticks) by
// the direction and the rewind's rush: a small forward catch, then a fast
// wind back that overshoots a touch and settles back onto twelve. The hour
// hand stays (a twelfth would not repeat seamlessly).
//
// Timing: the catch is short (an in-out), the rewind rushes and coasts (an
// ease-out), the settle eases onto the static frame. The turn ends on a whole
// turn, so a loop repeats with no seam. The hand stays clear of the arrow's
// head at every angle; a turn never scales, so there is no Intensity dial.
const CATCH: CubicBezier = [0.45, 0, 0.55, 1];
const REWIND: CubicBezier = [0.5, 0, 0.2, 1];
const SETTLE: CubicBezier = [0.4, 0, 0.3, 1];

const motion: IconMotionFile = {
  parts: {
    minute: { pivot: [12, 12] },
  },
  steps: [
    [
      {
        part: "minute",
        keyframes: { turn: [0, 0.03, -1.04, -1] },
        times: [0, 0.15, 0.8, 1],
        ease: [CATCH, REWIND, SETTLE],
        duration: 0.9,
      },
    ],
  ],
  seamless: true,
  dials: { intensity: false, loop: true },
};

export default motion;
