import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// power: the button is pressed. The stem is the actor; the ring is the stage
// and holds still. The stem presses straight down into the ring, as a finger
// pushes the switch, then springs back up a little past its rest and settles.
// Pure translation, so the stem keeps its length and weight; its foot stays
// well clear of the ring's bottom.
//
// Timing: the press is quick and firm (an in-out that arrives fast); the
// spring back is an impulse up; the last leg settles onto the static frame,
// so a loop repeats with no seam.
const PRESS: CubicBezier = [0.5, 0, 0.75, 1];
const SPRING: CubicBezier = [0.16, 1, 0.3, 1];
const SETTLE: CubicBezier = [0.3, 0.7, 0.3, 1];

const motion: IconMotionFile = {
  parts: {
    stem: { pivot: [12, 11.25] },
  },
  steps: [
    [
      {
        part: "stem",
        keyframes: { y: [0, 1.5, -0.3, 0] },
        times: [0, 0.3, 0.64, 1],
        ease: [PRESS, SPRING, SETTLE],
        duration: 0.55,
      },
    ],
  ],
  intensity: { min: 0.5, max: 2 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
