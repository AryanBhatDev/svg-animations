import type { CubicBezier } from "@/lib/engine";
import { SWING_EASE } from "@/lib/engine/runtime-constants.generated";
import type { IconMotionFile } from "@/lib/icons/source";

// shield-alert: a threat is flagged. The shield and its exclamation mark are
// one actor (the mark never slides inside the shield); there is no stage.
// It is a warning jolt, a sign shaken on its point: the shield rocks about
// its tip, [12, 20.75], a sharp kick left and then quick, shrinking swings,
// and stands upright again.
//
// Told from shield (one knock about its grip and a single recovery) and
// alert-triangle (a sideways slide): this one rattles about its point, fast
// and short, several swings in half a second.
//
// Timing: the kick is an impulse; the swings keep an even, quick period with
// the swing ease, and the last leg eases onto rest, so a loop repeats with no
// seam.
const KICK: CubicBezier = [0.2, 0.9, 0.35, 1];

const motion: IconMotionFile = {
  parts: {
    shield: { pivot: [12, 20.75] },
  },
  steps: [
    [
      {
        part: "shield",
        keyframes: { rotate: [0, -6, 5, -3.5, 1.5, 0] },
        times: [0, 0.16, 0.36, 0.56, 0.76, 1],
        ease: [KICK, SWING_EASE, SWING_EASE, SWING_EASE, SWING_EASE],
        duration: 0.55,
      },
    ],
  ],
  // At 1.5 (9°) the shield's top corners (stroke included) stay over a unit
  // inside the box.
  intensity: { min: 0.5, max: 1.5 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
