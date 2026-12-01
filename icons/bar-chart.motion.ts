import type { CubicBezier } from "@/lib/engine";
import { SWING_EASE } from "@/lib/engine/runtime-constants.generated";
import type { IconMotionFile } from "@/lib/icons/source";

// bar-chart: the figures update. The three bars are the actors, each standing
// on the baseline (y 20, the pivot). Each sinks a quarter of its height, then
// grows up past its value by a tenth and settles back onto it, left to right
// a beat apart, like a chart refreshing. The bars only stretch along their
// own length (scaleY of a vertical stroke), so their width never changes;
// only their round caps lengthen or shorten slightly.
//
// Timing: the sink is an in-out; the growth is an impulse (fast off the
// baseline, slowing at its peak); the settle swings back onto the static
// frame, so a loop repeats with no seam.
const SINK: CubicBezier = [0.45, 0, 0.55, 1];
const GROW: CubicBezier = [0.16, 1, 0.3, 1];
const times = [0, 0.3, 0.68, 1];
const ease = [SINK, GROW, SWING_EASE];
const scaleY = [1, 0.75, 1.1, 1];
const bar = (part: string, delay: number) => ({ part, keyframes: { scaleY }, times, ease, duration: 0.6, delay });

const motion: IconMotionFile = {
  parts: {
    left: { pivot: [6, 20] },
    middle: { pivot: [12, 20] },
    right: { pivot: [18, 20] },
  },
  steps: [[bar("left", 0), bar("middle", 0.06), bar("right", 0.12)]],
  // At 1.5 the tall bar reaches 1.15 times its height (its cap 1.3 from the
  // top edge) and sinks to five-eighths of it.
  intensity: { min: 0.5, max: 1.5 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
