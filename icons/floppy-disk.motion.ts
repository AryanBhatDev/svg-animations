import type { CubicBezier } from "@/lib/engine";
import { SWING_EASE } from "@/lib/engine/runtime-constants.generated";
import type { IconMotionFile } from "@/lib/icons/source";

// floppy-disk: it saves. The whole disk (case, shutter and label, one part)
// is the actor: it is pressed down a unit, as a disk pushed into its drive
// (the save), then pops back up on the drive's spring a hair past rest and
// settles. A translate only, so no stroke changes weight.
//
// Timing: the press is an impulse (fast, slowing at the bottom), the pop an
// in-out, the settle swings onto the static frame, so a loop repeats with no
// seam.
const PRESS: CubicBezier = [0.2, 0.9, 0.35, 1];
const POP: CubicBezier = [0.45, 0, 0.55, 1];

const motion: IconMotionFile = {
  parts: {
    disk: { pivot: [12, 20.25] },
  },
  steps: [
    [
      {
        part: "disk",
        keyframes: { y: [0, 1, -0.15, 0] },
        times: [0, 0.28, 0.7, 1],
        ease: [PRESS, POP, SWING_EASE],
        duration: 0.6,
      },
    ],
  ],
  // At 2 the pressed disk's bottom (stroke included) is 1 inside the box.
  intensity: { min: 0.5, max: 2 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
