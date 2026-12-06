import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// brain: it thinks. The whole brain (one part: both hemispheres, the fissure
// and the folds) is the actor; there is no stage. It swells gently from its
// middle and eases back, a slow pulse of activity, like a mind working. The
// swell is kept small (5% at intensity 1) because scaling a stroked part
// scales its stroke too; the growth reads while the weight barely changes.
//
// Told apart from heart (a two-beat lub-dub with a strong impulse) and the
// pop-ins (star, plus marks: a fast pop that overshoots): the brain's pulse is
// one slow, even breath with no overshoot, a steady hum of thought.
//
// Timing: the swell and the release are both in-outs, the release a little
// longer, so it eases onto the static frame and a loop pulses again with no
// seam.
const SWELL: CubicBezier = [0.45, 0, 0.55, 1];
const RELEASE: CubicBezier = [0.4, 0, 0.3, 1];

const motion: IconMotionFile = {
  parts: {
    brain: { pivot: [12, 12] },
  },
  steps: [
    [
      {
        part: "brain",
        keyframes: { scale: [1, 1.05, 1] },
        times: [0, 0.42, 1],
        ease: [SWELL, RELEASE],
        duration: 0.9,
      },
    ],
  ],
  // At 1.4 the swell is 7%, the most the stroke can grow and still read as
  // the family's weight; the lobes stay inside the box.
  intensity: { min: 0.5, max: 1.4 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
