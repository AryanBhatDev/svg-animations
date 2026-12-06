import type { CubicBezier } from "@/lib/engine";
import { SWING_EASE } from "@/lib/engine/runtime-constants.generated";
import type { IconMotionFile } from "@/lib/icons/source";

// zoom-out: it steps back. The whole glass (lens, handle and the minus inside)
// is the actor; there is no stage. It shrinks about the lens's centre, as the
// view draws away, then settles back a hair over its size and returns to it.
// zoom-in is the same motion the other way.
//
// The scale is kept small (6% at intensity 1) because scaling a stroked part
// scales its stroke too; at that size the lens's shrink reads while the line
// weight barely changes.
//
// Timing: the shrink is an impulse (quick, slowing at its smallest); the
// return is a pendulum swing through rest, and the last leg eases onto the
// static frame, so a loop repeats with no seam.
const SHRINK: CubicBezier = [0.2, 0.85, 0.3, 1];
const SETTLE: CubicBezier = [0.3, 0.7, 0.3, 1];

const motion: IconMotionFile = {
  parts: {
    glass: { pivot: [10.75, 10.75] },
  },
  steps: [
    [
      {
        part: "glass",
        keyframes: { scale: [1, 0.94, 1.01, 1] },
        times: [0, 0.42, 0.78, 1],
        ease: [SHRINK, SWING_EASE, SETTLE],
        duration: 0.65,
      },
    ],
  ],
  // At 1.5 (9%) the stroke strays at most ~9% from its weight; the glass
  // only ever leaves the box by growing, and its 1.5% swing over stays
  // well inside.
  intensity: { min: 0.5, max: 1.5 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
