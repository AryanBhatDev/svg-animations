import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// shield-check: the mark is written. The check is the actor; the shield is
// the stage and holds still. The check is check-circle's mark, one stroke,
// and the motion is the pen making it: from the short leg's top, down into
// the corner and up the long arm, the order the path is authored in. It
// starts on the static frame: the mark first runs back from its tip into the
// pen (rewound, never wiped), then is written out again in one stroke, ending
// on the finished mark.
//
// Timing: as check-circle's: the retract is short and gathers speed (an
// ease-in, 0.15 s); the writing gathers speed into the corner and slows as
// the pen lifts off the long arm (an in-out, 0.5 s). Each cycle starts and
// ends full, so a loop repeats with no seam.
const RETRACT: CubicBezier = [0.55, 0, 1, 0.45];
const WRITE: CubicBezier = [0.65, 0, 0.35, 1];

const motion: IconMotionFile = {
  parts: {
    check: { pivot: [12, 11.75] },
  },
  steps: [[{ part: "check", draw: true, retract: { duration: 0.15, ease: RETRACT }, duration: 0.5, ease: WRITE }]],
  seamless: true,
  // A draw has no amplitude to scale.
  dials: { intensity: false, loop: true },
};

export default motion;
