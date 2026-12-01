import type { CubicBezier } from "@/lib/engine";
import { SWING_EASE } from "@/lib/engine/runtime-constants.generated";
import type { IconMotionFile } from "@/lib/icons/source";

// layout-dashboard: the widgets rearrange. The two short dividers are the
// actors; the frame and the centre divider are the stage and hold still. The
// left column's divider rises four units as the right column's drops four, so
// the tall panel and the short panel in each column trade heights (10.25 and
// 6.25), hold a beat, and trade back, landing a hair past their slots before
// they settle. The panels resize by moving their shared edge, never by
// scaling, so every stroke keeps its weight.
//
// Timing: each trade is an in-out, like a widget dragged to a new size; the
// held beat lets the swapped layout read; the last leg eases onto the static
// frame, so a loop repeats with no seam. The move is exactly the trade (4),
// so intensity is fixed: more or less would leave the panels between sizes.
const TRADE: CubicBezier = [0.6, 0, 0.3, 1];
const times = [0, 0.38, 0.54, 0.86, 1];
const ease = [TRADE, SWING_EASE, TRADE, SWING_EASE];

const motion: IconMotionFile = {
  parts: {
    left: { pivot: [7.875, 14] },
    right: { pivot: [16.125, 10] },
  },
  steps: [
    [
      { part: "left", keyframes: { y: [0, -4, -4, 0.15, 0] }, times, ease, duration: 0.9 },
      { part: "right", keyframes: { y: [0, 4, 4, -0.15, 0] }, times, ease, duration: 0.9 },
    ],
  ],
  seamless: true,
  dials: { intensity: false, loop: true },
};

export default motion;
