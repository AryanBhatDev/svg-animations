import { SWING_EASE } from "@/lib/engine/runtime-constants.generated";
import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// x-circle: a refusal, a head shaken "no". The ring is the actor: it shakes
// side to side once, a sharp kick to the left, then back and forth with each
// swing smaller, and settles. The cross is the stage and stays put (it is not
// a part), so the "no" it says holds firm while the ring around it shakes. A
// circle turning about its centre looks the same, so the shake is a sideways
// travel, not a turn.
//
// Timing: the first kick is an impulse (fast out, slowing at the far side);
// the later swings keep an even period with the swing ease, and the last leg
// eases onto rest, so a loop repeats with no seam.
const KICK: CubicBezier = [0.2, 0.9, 0.35, 1];

const motion: IconMotionFile = {
  parts: {
    ring: { pivot: [12, 12] },
  },
  steps: [
    [
      {
        part: "ring",
        keyframes: { x: [0, -1, 0.9, -0.5, 0.2, 0] },
        times: [0, 0.16, 0.36, 0.56, 0.76, 1],
        ease: [KICK, SWING_EASE, SWING_EASE, SWING_EASE, SWING_EASE],
        duration: 0.55,
      },
    ],
  ],
  // At 2 the ring's stroke reaches within half a unit of the box's sides, and
  // its inner edge still clears the cross by two and a half units.
  intensity: { min: 0.5, max: 2 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
