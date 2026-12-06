import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// thermometer: the temperature goes up. The glass (tube and bulb, one
// outline) and the pool of mercury in the bulb are the stage and hold still;
// the column of mercury above the pool is the actor. It starts on the static
// frame: the column first drops back into the bulb (cooled), then climbs
// slowly up the tube, as the reading rises, and stops at its static level.
//
// The column is drawn up from the pool (a draw from its foot, the path runs
// bottom to top), so its line keeps its weight and the reading's top is
// always a round cap; the pool's stroke overlaps the column's foot, so the
// bulb is never empty.
//
// Timing: the drop is short and gathers (an ease-in, 0.2 s); the climb is
// slow and steady, easing only into the reading (0.75 s). Each cycle starts
// and ends at the static level, so a loop repeats with no seam.
const DROP: CubicBezier = [0.55, 0, 1, 0.45];
const CLIMB: CubicBezier = [0.35, 0, 0.3, 1];

const motion: IconMotionFile = {
  parts: {
    mercury: { pivot: [12, 16] },
  },
  steps: [[{ part: "mercury", draw: true, retract: { duration: 0.18, ease: DROP }, duration: 0.72, ease: CLIMB }]],
  seamless: true,
  // A draw has no amplitude to scale.
  dials: { intensity: false, loop: true },
};

export default motion;
