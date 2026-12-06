import type { CubicBezier } from "@/lib/engine";
import { SWING_EASE } from "@/lib/engine/runtime-constants.generated";
import type { IconMotionFile } from "@/lib/icons/source";

// chevron-down: the chevron points the way the content opens. The chevron is
// the actor; there is no stage. It dips a unit and a half downward, the way it
// points, and comes back up to rest.
//
// Timing: the dip is an impulse, fast off the mark and slowing at its lowest
// point; the return is an in-out that settles onto the static frame, so a loop
// repeats with no seam.
const DIP: CubicBezier = [0.2, 0.9, 0.3, 1];

const motion: IconMotionFile = {
  parts: {
    chevron: { pivot: [12, 12.25] },
  },
  steps: [
    [
      {
        part: "chevron",
        keyframes: { y: [0, 1.5, 0] },
        times: [0, 0.4, 1],
        ease: [DIP, SWING_EASE],
        duration: 0.55,
      },
    ],
  ],
  intensity: { min: 0.5, max: 2 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
