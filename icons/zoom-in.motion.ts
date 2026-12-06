import type { CubicBezier } from "@/lib/engine";
import { SWING_EASE } from "@/lib/engine/runtime-constants.generated";
import type { IconMotionFile } from "@/lib/icons/source";

// zoom-in: it magnifies. The whole glass (lens, handle and the plus inside)
// is the actor; there is no stage. It grows about the lens's centre, as the
// view swells under a magnifier, then settles back a hair under its size and
// returns to it. zoom-out is the same motion the other way.
//
// The scale is kept small (6% at intensity 1) because scaling a stroked part
// scales its stroke too; at that size the lens's growth reads (its rim moves
// about 0.4 of a unit, the handle's end 0.55) while the line weight barely
// changes.
//
// Timing: the grow is an impulse (quick, slowing at its largest); the return
// is a pendulum swing through rest, and the last leg eases onto the static
// frame, so a loop repeats with no seam.
const GROW: CubicBezier = [0.2, 0.85, 0.3, 1];
const SETTLE: CubicBezier = [0.3, 0.7, 0.3, 1];

const motion: IconMotionFile = {
  parts: {
    glass: { pivot: [10.75, 10.75] },
  },
  steps: [
    [
      {
        part: "glass",
        keyframes: { scale: [1, 1.06, 0.99, 1] },
        times: [0, 0.42, 0.78, 1],
        ease: [GROW, SWING_EASE, SETTLE],
        duration: 0.65,
      },
    ],
  ],
  // At 1.5 (9%) the handle's end (stroke included) stays about two units
  // inside the box and the stroke strays at most ~9% from its weight.
  intensity: { min: 0.5, max: 1.5 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
