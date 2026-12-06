import type { CubicBezier } from "@/lib/engine";
import { SWING_EASE } from "@/lib/engine/runtime-constants.generated";
import type { IconMotionFile } from "@/lib/icons/source";

// quote: someone is quoted. The two marks are the actor, one part, so they
// move as one; there is no stage. They hop up together, as a voice lifts on
// a quoted word, fall back to their line, give a small bounce and settle.
// They only travel, so the strokes keep their weight.
//
// Told apart from layers (sheets spread apart and stack back): nothing parts,
// the whole pair leaves its line and lands on it again.
//
// Timing: the hop is an impulse that brakes at its top; the fall is an
// ease-in, arriving with speed; the bounce is a short ease-out and the last
// leg eases onto the static frame, so a loop repeats with no seam.
const HOP: CubicBezier = [0.2, 0.8, 0.35, 1];
const FALL: CubicBezier = [0.5, 0, 0.8, 0.5];
const BOUNCE: CubicBezier = [0.2, 0.6, 0.4, 1];

const motion: IconMotionFile = {
  parts: {
    marks: { pivot: [12, 18.75] },
  },
  steps: [
    [
      {
        part: "marks",
        keyframes: { y: [0, -1.5, 0, -0.25, 0] },
        times: [0, 0.36, 0.66, 0.82, 1],
        ease: [HOP, FALL, BOUNCE, SWING_EASE],
        duration: 0.65,
      },
    ],
  ],
  // At 2 the marks hop 3: their tops (stroke included) reach 1, inside the
  // box.
  intensity: { min: 0.5, max: 2 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
