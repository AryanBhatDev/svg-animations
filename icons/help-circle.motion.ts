import { SWING_EASE } from "@/lib/engine/runtime-constants.generated";
import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// help-circle: hm? The question mark (hook and dot, one part) is the actor:
// it tilts its head to one side, quizzical, holds the look a beat, and
// straightens, swinging a touch past upright before it settles. It tilts
// about its dot, [12, 16.5], the way a head tilts on its neck: the dot stays
// where it is and the hook leans. The ring is the stage and holds still.
//
// Timing: the tilt leaves quickly and slows into the lean (an ease-out); the
// hold drifts a degree further; the return is a swing past upright, and the
// last leg eases onto rest, so a loop repeats with no seam.
const TILT: CubicBezier = [0.25, 0.8, 0.35, 1];
const HOLD: CubicBezier = [0.4, 0, 0.6, 1];
const SETTLE: CubicBezier = [0.3, 0.7, 0.3, 1];

const motion: IconMotionFile = {
  parts: {
    mark: { pivot: [12, 16.5] },
  },
  steps: [
    [
      {
        part: "mark",
        keyframes: { rotate: [0, -14, -15, 3, 0] },
        times: [0, 0.25, 0.5, 0.8, 1],
        ease: [TILT, HOLD, SWING_EASE, SETTLE],
        duration: 0.85,
      },
    ],
  ],
  // At 1.5 the hook leans 22 degrees and its stroke still clears the ring's
  // inner edge by more than two units.
  intensity: { min: 0.5, max: 1.5 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
