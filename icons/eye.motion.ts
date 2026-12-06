import type { CubicBezier } from "@/lib/engine";
import { SWING_EASE } from "@/lib/engine/runtime-constants.generated";
import type { IconMotionFile } from "@/lib/icons/source";

// eye: it blinks. The upper lid is the actor: it folds down on the line
// between the eye's corners (y = 12) until it lies on the lower lid, a closed
// eye, then lifts back open. The lower lid is the stage and holds still. The
// pupil does not move; it is covered: it shrinks onto its own bottom edge
// while the lid's edge passes over it, and grows back as the lid uncovers it.
//
// Timing: a blink shuts fast and opens slower. The lid accelerates shut (an
// ease-in onto the lower lid), rests closed a moment, then lifts and coasts
// open to the static frame (an ease-out). The pupil's keys sit where the
// lid's edge crosses the pupil's top (y = 9) and bottom (y = 15). A flip
// cannot shrink (half a blink never closes), so intensity is fixed.
const SHUT: CubicBezier = [0.55, 0, 0.9, 0.5];
const OPEN: CubicBezier = [0.22, 1, 0.36, 1];
const COVER: CubicBezier = [0.4, 0, 0.6, 1];

const motion: IconMotionFile = {
  parts: {
    lid: { pivot: [12, 12] },
    pupil: { pivot: [12, 15] },
  },
  steps: [
    [
      {
        part: "lid",
        keyframes: { scaleY: [1, -1, -1, 1] },
        times: [0, 0.3, 0.4, 1],
        ease: [SHUT, SWING_EASE, OPEN],
        duration: 0.5,
      },
      {
        part: "pupil",
        keyframes: { scaleY: [1, 1, 0, 0, 1, 1] },
        times: [0, 0.15, 0.26, 0.46, 0.62, 1],
        ease: [SWING_EASE, COVER, SWING_EASE, COVER, SWING_EASE],
        duration: 0.5,
      },
    ],
  ],
  seamless: true,
  dials: { intensity: false, loop: true },
};

export default motion;
