import type { CubicBezier } from "@/lib/engine";
import { SWING_EASE } from "@/lib/engine/runtime-constants.generated";
import type { IconMotionFile } from "@/lib/icons/source";

// bar-chart: the figures update. The three bars are the actors, each standing
// on the baseline (y 20, the pivot). Each sinks a quarter of its height, then
// grows up past its value by a tenth and settles back onto it, left to right
// a beat apart, like a chart refreshing. The bars only stretch along their
// own length (scaleY of a vertical stroke), so their width never changes.
// The stretch would flatten or point their round caps too (and lift the
// bars' feet off y 20), so each bar is a middle, its ends tucked a cap radius
// in, that stretches from the baseline, a fixed foot piece and a top piece
// (each a cap radius long) that rides up and down with the bar's top. The
// middle's stretched caps always end on the pieces' inner ends, under them,
// and the bars' ends stay true round caps.
//
// Timing: the sink is an in-out; the growth is an impulse (fast off the
// baseline, slowing at its peak); the settle swings back onto the static
// frame, so a loop repeats with no seam.
const SINK: CubicBezier = [0.45, 0, 0.55, 1];
const GROW: CubicBezier = [0.16, 1, 0.3, 1];
const times = [0, 0.3, 0.68, 1];
const ease = [SINK, GROW, SWING_EASE];
const scaleY = [1, 0.75, 1.1, 1];
// A bar `length` tall: its middle stretches, its top piece moves with the top.
const bar = (part: string, length: number, delay: number) => [
  { part, keyframes: { scaleY }, times, ease, duration: 0.6, delay },
  { part: `${part}-top`, keyframes: { y: scaleY.map((s) => length * (1 - s)) }, times, ease, duration: 0.6, delay },
];

const motion: IconMotionFile = {
  parts: {
    left: { pivot: [6, 20] },
    "left-top": { pivot: [6, 13] },
    middle: { pivot: [12, 20] },
    "middle-top": { pivot: [12, 4.5] },
    right: { pivot: [18, 20] },
    "right-top": { pivot: [18, 9.5] },
  },
  steps: [[...bar("left", 7, 0), ...bar("middle", 15.5, 0.06), ...bar("right", 10.5, 0.12)]],
  // At 1.5 the tall bar reaches 1.15 times its height (its cap 1.3 from the
  // top edge) and sinks to five-eighths of it.
  intensity: { min: 0.5, max: 1.5 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
