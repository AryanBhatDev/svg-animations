import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// table: a column is resized. The column divider is the actor; the frame and
// the row lines are the stage and hold still. The divider is dragged right
// across exactly one column (5.5, a cell's width), so the narrow first column
// and the wide second one trade widths, holds there, and is dragged back. Its
// ends ride the frame's straight top and bottom edges the whole way, and it
// crosses the row lines, so the grid stays a grid.
//
// Told apart from sidebar (its only divider opens a panel a unit and a half,
// a drawer's ease-out and an overshoot): this one travels a whole column of
// a grid, with a drag's in-out each way and no overshoot, landing on a
// column line.
//
// Timing: each drag is an in-out, like a column edge pulled with the mouse
// and let go; the hold lets the resized columns read; the drag back eases
// onto the static frame, so a loop repeats with no seam. The move is exactly
// one column, so intensity is fixed.
const DRAG: CubicBezier = [0.6, 0, 0.3, 1];
const HOLD: CubicBezier = [0, 0, 1, 1];

const motion: IconMotionFile = {
  parts: {
    divider: { pivot: [9.25, 12] },
  },
  steps: [
    [
      {
        part: "divider",
        keyframes: { x: [0, 5.5, 5.5, 0] },
        times: [0, 0.4, 0.56, 1],
        ease: [DRAG, HOLD, DRAG],
        duration: 0.85,
      },
    ],
  ],
  seamless: true,
  dials: { intensity: false, loop: true },
};

export default motion;
