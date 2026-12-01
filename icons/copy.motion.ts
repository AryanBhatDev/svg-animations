import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// copy: a copy being made. The front sheet is the actor: it slides a unit and
// a quarter off the back sheet, down and to the right along the diagonal the
// pair is stacked on, pauses there as the copy, and slides back on. The back
// sheet is the stage and holds still (it is not a part).
//
// Timing: the slide off is an impulse that coasts to a stop; a short hold;
// the slide back is an in-out that eases onto the static frame, so a loop
// repeats with no seam.
const OFF: CubicBezier = [0.2, 0.85, 0.3, 1];
const HOLD: CubicBezier = [0.4, 0, 0.6, 1];
const ON: CubicBezier = [0.45, 0, 0.2, 1];
const times = [0, 0.35, 0.55, 1];
const ease = [OFF, HOLD, ON];

const motion: IconMotionFile = {
  parts: {
    sheet: { pivot: [14.25, 14.25] },
  },
  steps: [
    [
      {
        part: "sheet",
        keyframes: { x: [0, 1.25, 1.15, 0], y: [0, 1.25, 1.15, 0] },
        times,
        ease,
        duration: 0.75,
      },
    ],
  ],
  // At 2 the sheet's corner (stroke included) is three quarters of a unit
  // inside the 24×24 box.
  intensity: { min: 0.5, max: 2 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
