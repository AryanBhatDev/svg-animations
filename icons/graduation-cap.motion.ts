import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// graduation-cap: the cap is tipped. The cap (one part: the board, the crown
// under it and the tassel) is the actor; the head under it is the stage, not
// drawn. It is raised off the head and tilted up about its back-left corner
// [2.75, 9] at the same time, as a hand tips a cap by its brim, holds it up
// a beat, and sets it back down with a small landing give. Turn and lift
// only, so no stroke changes weight.
//
// Told apart from crown (it rocks side to side about its base): the cap tips
// one way only, holds, and lands.
//
// Timing: an ease-out lift, a held pose, an ease-in drop that overshoots
// just past rest (the landing), and an ease-out settle onto the static frame,
// so a loop repeats with no seam.
const LIFT: CubicBezier = [0.16, 1, 0.3, 1];
const HOLD: CubicBezier = [0, 0, 1, 1];
const DROP: CubicBezier = [0.5, 0, 0.75, 0.6];
const SETTLE: CubicBezier = [0.2, 0, 0.3, 1];
const times = [0, 0.3, 0.5, 0.82, 1];
const ease = [LIFT, HOLD, DROP, SETTLE];

const motion: IconMotionFile = {
  parts: {
    cap: { pivot: [2.75, 9] },
  },
  steps: [
    [
      {
        part: "cap",
        keyframes: { rotate: [0, -8, -8, 1, 0], y: [0, -1.25, -1.25, 0.15, 0] },
        times,
        ease,
        duration: 0.85,
      },
    ],
  ],
  // At 1.4 the board's top corner (stroke included) stays inside the box's
  // top edge.
  intensity: { min: 0.5, max: 1.4 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
