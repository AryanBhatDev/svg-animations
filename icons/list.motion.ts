import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// list: the list is reordered. The top two rows (bullet and line each) are the
// actors; the bottom row is the stage and holds still. The top row moves down
// one line while the second row rises into its place, the two trade places,
// hold a beat, and trade back. They only travel, so the strokes keep their
// weight.
//
// Timing: each trade is an in-out, like a row dragged and dropped into a new
// slot; the rows pass each other at full speed, so their crossing is brief.
// The trade back eases onto the static frame, so a loop repeats with no seam.
// The move is exactly one line (5.5), so intensity is fixed: more or less
// would leave the rows between lines.
const TRADE: CubicBezier = [0.6, 0, 0.3, 1];
const times = [0, 0.42, 0.58, 1];
const ease = [TRADE, TRADE, TRADE];

const motion: IconMotionFile = {
  parts: {
    first: { pivot: [12, 6.5] },
    second: { pivot: [12, 12] },
  },
  steps: [
    [
      { part: "first", keyframes: { y: [0, 5.5, 5.5, 0] }, times, ease, duration: 0.85 },
      { part: "second", keyframes: { y: [0, -5.5, -5.5, 0] }, times, ease, duration: 0.85 },
    ],
  ],
  seamless: true,
  dials: { intensity: false, loop: true },
};

export default motion;
