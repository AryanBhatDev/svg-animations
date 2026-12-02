import type { CubicBezier } from "@/lib/engine";
import { SWING_EASE } from "@/lib/engine/runtime-constants.generated";
import type { IconMotionFile } from "@/lib/icons/source";

// git-commit: a commit is made. The node is the actor; the line through it,
// the history, is the stage and holds still. The node pops up in scale on
// the line, as a new point lands in the history, dips a hair under its size
// and settles. It scales about its own centre, so it stays threaded on the
// line; the line's ends stop short enough that their round caps stay hidden
// in the ring's stroke at every size the pop reaches.
//
// The scale is kept small (12% out, 3% under at intensity 1) because scaling
// a stroked part scales its stroke too; the ring's growth reads while its
// weight barely changes.
//
// Timing: the pop is an impulse, fast and braking at its largest; the dip and
// the settle are pendulum swings, and the last leg eases onto the static
// frame, so a loop repeats with no seam.
const POP: CubicBezier = [0.16, 1, 0.3, 1];

const motion: IconMotionFile = {
  parts: {
    node: { pivot: [12, 12] },
  },
  steps: [
    [
      {
        part: "node",
        keyframes: { scale: [1, 1.12, 0.97, 1] },
        times: [0, 0.35, 0.7, 1],
        ease: [POP, SWING_EASE, SWING_EASE],
        duration: 0.55,
      },
    ],
  ],
  // At 1.4 the ring grows 17% and the line's caps just reach its inner edge.
  intensity: { min: 0.5, max: 1.4 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
