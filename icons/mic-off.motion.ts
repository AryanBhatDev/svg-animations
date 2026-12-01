import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// mic-off: a muted microphone. The capsule is the actor; the stand (mic's
// cradle, stem and base, verbatim) and the slash (eye-off's) are the stage
// and hold still. An off icon is the thing stopped, so the mic doesn't pick
// up a voice: the capsule tries a small dip in its cradle and stops, held,
// then is drawn back to rest with no rebound (mic's own bob springs past
// rest; this one doesn't). Pure translation; the capsule stays clear of the
// cradle's bottom.
//
// Timing: a quick dip (ease-out impulse) that halts, a short hold, and an
// in-out return that settles onto the static frame, so a loop repeats with
// no seam.
const DIP: CubicBezier = [0.16, 1, 0.3, 1];
const RETURN: CubicBezier = [0.45, 0, 0.55, 1];

const motion: IconMotionFile = {
  parts: {
    capsule: { pivot: [12, 13.5] },
  },
  steps: [
    [
      {
        part: "capsule",
        keyframes: { y: [0, 0.6, 0.6, 0] },
        times: [0, 0.25, 0.45, 1],
        ease: [DIP, RETURN, RETURN],
        duration: 0.6,
      },
    ],
  ],
  // At 2 the capsule's bottom stroke still clears the cradle's.
  intensity: { min: 0.5, max: 2 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
