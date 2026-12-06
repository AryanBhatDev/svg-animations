import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// eye-off: the eye is struck out. The slash is the actor; the eye (eye's
// lids and pupil, verbatim) is the stage and holds still: an off icon is the
// thing stopped, so the eye never blinks. The slash is one stroke and the
// motion is the hand striking it: from the top left, down through the pupil
// to the bottom right, the order the path is authored in. It starts on the
// static frame: the slash first runs back from its tip into the pen (rewound,
// never wiped), then is struck again in one stroke, ending on the full mark.
//
// Timing: as check's: the retract is short and gathers speed (an ease-in,
// 0.15 s); the strike leaves fast and slows as the pen lifts at the bottom
// right (a steep in-out, 0.45 s). Each cycle starts and ends full, so a loop
// repeats with no seam.
const RETRACT: CubicBezier = [0.55, 0, 1, 0.45];
const STRIKE: CubicBezier = [0.5, 0, 0.2, 1];

const motion: IconMotionFile = {
  parts: {
    slash: { pivot: [12, 12] },
  },
  steps: [[{ part: "slash", draw: true, retract: { duration: 0.15, ease: RETRACT }, duration: 0.45, ease: STRIKE }]],
  seamless: true,
  // A draw has no amplitude to scale.
  dials: { intensity: false, loop: true },
};

export default motion;
