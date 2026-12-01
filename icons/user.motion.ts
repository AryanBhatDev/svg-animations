import type { CubicBezier } from "@/lib/engine";
import { SWING_EASE } from "@/lib/engine/runtime-constants.generated";
import type { IconMotionFile } from "@/lib/icons/source";

// user: someone acknowledging you with a nod. The head is the actor; the
// shoulders are the stage and hold still (they are not a part). Seen from the
// front, a nod is the head dipping a unit and coming back up, and as it tips
// forward the face foreshortens: it squashes a little in height on the same
// keys, so the dip reads as a tip rather than a slide. It rises a touch past
// home and settles.
//
// Timing: the dip is quick and slows at the bottom (a nod is a deliberate,
// small gesture); the rise is an in-out that overshoots a quarter unit; the
// last leg eases out onto the static frame, so a loop repeats with no seam.
const DIP: CubicBezier = [0.3, 0.7, 0.4, 1];
const SETTLE: CubicBezier = [0.33, 0, 0.2, 1];
const times = [0, 0.35, 0.75, 1];
const ease = [DIP, SWING_EASE, SETTLE];

const motion: IconMotionFile = {
  parts: {
    head: { pivot: [12, 8] },
  },
  steps: [
    [
      {
        part: "head",
        keyframes: { y: [0, 1, -0.25, 0], scaleY: [1, 0.92, 1, 1] },
        times,
        ease,
        duration: 0.65,
      },
    ],
  ],
  // At 1.5 the dip still leaves half a unit between the chin's stroke and the
  // shoulders'; much further and the head would touch them.
  intensity: { min: 0.5, max: 1.5 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
