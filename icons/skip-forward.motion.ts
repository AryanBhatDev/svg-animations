import type { CubicBezier } from "@/lib/engine";
import { SWING_EASE } from "@/lib/engine/runtime-constants.generated";
import type { IconMotionFile } from "@/lib/icons/source";

// skip-forward: it jumps to the next track. The triangle (play's, at 0.8) is
// the actor; the bar is the stage, the end of the track, and holds still. The
// triangle jumps forward, the way it points, up to the bar, rests against it a
// beat, then comes back, carrying a hair past rest before it settles. It only
// travels, so its stroke keeps its weight.
//
// Timing: the jump is an impulse, fast off the mark and braking as it reaches
// the bar; the hold is the touch; the return is an in-out and the last leg
// eases onto the static frame, so a loop repeats with no seam.
const JUMP: CubicBezier = [0.2, 0.9, 0.3, 1];
const BACK: CubicBezier = [0.45, 0, 0.35, 1];

const motion: IconMotionFile = {
  parts: {
    triangle: { pivot: [9.75, 12] },
  },
  steps: [
    [
      {
        part: "triangle",
        keyframes: { x: [0, 2.5, 2.5, -0.2, 0] },
        times: [0, 0.32, 0.45, 0.82, 1],
        ease: [JUMP, SWING_EASE, BACK, SWING_EASE],
        duration: 0.7,
      },
    ],
  ],
  // At 1.4 the tip's stroke stops a fifth of a unit short of the bar's.
  intensity: { min: 0.5, max: 1.4 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
