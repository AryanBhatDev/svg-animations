import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// check: the mark is written. The check is one stroke, and the motion is the
// pen making it: it starts at the short leg's top, runs down into the corner
// and sweeps up the long arm, the way a hand writes a tick. The path is
// authored in that order, so the stroke draws from its first point. Nothing
// else moves; the finished stroke is the static frame.
//
// Timing: a hand gathers speed into the stroke and slows as it lifts off the
// end of the long arm, an in-out over 0.5 s. A loop rewinds the stroke and
// writes it again, so it never wipes a shown icon.
const WRITE: CubicBezier = [0.65, 0, 0.35, 1];

const motion: IconMotionFile = {
  parts: {
    check: { pivot: [12, 12] },
  },
  steps: [[{ part: "check", draw: true, duration: 0.5, ease: WRITE }]],
  seamless: true,
  // A draw has no amplitude to scale.
  dials: { intensity: false, loop: true },
};

export default motion;
