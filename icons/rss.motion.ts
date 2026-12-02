import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// rss: a feed publishes. The two arcs are the actors; the dot (the source)
// is the stage and holds still. A new post goes out: the arcs swell outward
// about the dot, the shared centre of both, so each grows in radius and
// stays concentric (wifi's arcs slide straight up, cast's push diagonally;
// these widen in place). The inner arc goes first and the outer follows a
// clear beat later, each back before the next peaks, so the swell is seen
// travelling out from the dot. The swell is a small uniform scale (at most
// 12%), so the stroke's weight barely changes.
//
// Timing: an ease-out swell, an in-out return a touch under rest and an
// ease-out settle onto the static frame, so a loop repeats with no seam.
const SWELL: CubicBezier = [0.16, 1, 0.3, 1];
const RETURN: CubicBezier = [0.45, 0, 0.55, 1];
const SETTLE: CubicBezier = [0.3, 0.7, 0.3, 1];
const times = [0, 0.35, 0.75, 1];
const ease = [SWELL, RETURN, SETTLE];

const motion: IconMotionFile = {
  parts: {
    inner: { pivot: [4.5, 19.5] },
    outer: { pivot: [4.5, 19.5] },
  },
  steps: [
    [
      { part: "inner", keyframes: { scale: [1, 1.12, 0.99, 1] }, times, ease, duration: 0.5 },
      { part: "outer", keyframes: { scale: [1, 1.06, 0.995, 1] }, times, ease, duration: 0.5, delay: 0.16 },
    ],
  ],
  // At 1.5 the outer arc (scaled 1.09) keeps its ends and stroke in the box.
  intensity: { min: 0.5, max: 1.5 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
