import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// file-spreadsheet: the sheet scrolls. The row lines are the actor; the page
// (outline and dog-ear), the grid's frame and its column line are the stage
// and hold still. The two row lines slide down exactly one row (3.5) and
// back, as the sheet scrolls a row. The top row line lies on the frame's top
// edge at rest, and after one row down the lowest lies on its bottom edge, so
// the grid shows two whole rows on every frame and never runs off the
// frame. A translate only, so no stroke changes weight.
//
// Told apart from table (its column divider is dragged right one column):
// here every row line moves together, down, a scroll rather than a resize.
//
// Timing: an in-out scroll down, a short hold so the moved rows read, and an
// in-out scroll back that eases onto the static frame, so a loop repeats with
// no seam. The move is exactly one row, so intensity is fixed.
const SCROLL: CubicBezier = [0.6, 0, 0.3, 1];
const HOLD: CubicBezier = [0, 0, 1, 1];

const motion: IconMotionFile = {
  parts: {
    rows: { pivot: [12, 14.5] },
  },
  steps: [
    [
      {
        part: "rows",
        keyframes: { y: [0, 3.5, 3.5, 0] },
        times: [0, 0.4, 0.56, 1],
        ease: [SCROLL, HOLD, SCROLL],
        duration: 0.8,
      },
    ],
  ],
  seamless: true,
  dials: { intensity: false, loop: true },
};

export default motion;
