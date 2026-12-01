import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// lock: the padlock snaps shut. The shackle is the actor: it springs up out
// of the body, open, then drops back in, sinking a hair past its seat (the
// click) and settling. The body and keyhole are the stage and hold still
// (they are not parts). The shackle's legs end on the body's top edge, so
// the small sink hides them under the body's stroke, never through it.
//
// Timing: the shackle pops up fast and slows at the top; it falls with an
// ease-in onto the body (the impact); the settle eases out onto the static
// frame, so a loop repeats with no seam.
const POP: CubicBezier = [0.2, 0.8, 0.35, 1];
const FALL: CubicBezier = [0.6, 0, 0.9, 0.5];
const SETTLE: CubicBezier = [0.3, 0.7, 0.3, 1];

const motion: IconMotionFile = {
  parts: {
    shackle: { pivot: [12, 11] },
  },
  steps: [
    [
      {
        part: "shackle",
        keyframes: { y: [0, -1.75, 0.3, 0] },
        times: [0, 0.4, 0.72, 1],
        ease: [POP, FALL, SETTLE],
        duration: 0.7,
      },
    ],
  ],
  // At 1.5 the raised shackle's crown (stroke included) is a unit from the
  // top of the box, and the sink stays inside the body's top stroke.
  intensity: { min: 0.5, max: 1.5 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
