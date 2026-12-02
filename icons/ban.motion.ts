import { SWING_EASE } from "@/lib/engine/runtime-constants.generated";
import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// ban: not allowed. The slash is the actor; the ring is the stage and holds
// still. The slash wags about the ring's centre, [12, 12], like a finger
// wagged "no": a sharp kick one way, back across, smaller each time, and it
// settles on its diagonal. It turns about the centre, so its ends stay on the
// ring the whole time.
//
// Told from x-circle (the ring shakes sideways while the cross holds): here
// the ring holds and the bar inside it wags.
//
// Timing: the kick is an impulse; the later swings keep an even period with
// the swing ease, and the last leg eases onto rest, so a loop repeats with no
// seam.
const KICK: CubicBezier = [0.2, 0.9, 0.35, 1];

const motion: IconMotionFile = {
  parts: {
    slash: { pivot: [12, 12] },
  },
  steps: [
    [
      {
        part: "slash",
        keyframes: { rotate: [0, -14, 11, -6, 2, 0] },
        times: [0, 0.16, 0.36, 0.56, 0.76, 1],
        ease: [KICK, SWING_EASE, SWING_EASE, SWING_EASE, SWING_EASE],
        duration: 0.6,
      },
    ],
  ],
  // The slash turns inside the ring, so the box never limits it; at 2 (28°)
  // the wag is as wide as still reads as a slash.
  intensity: { min: 0.5, max: 2 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
