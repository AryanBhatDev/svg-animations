import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// columns: the split is rebalanced. The middle divider is the actor; the
// frame is the stage and holds still. The divider is dragged left until the
// left column is a third of the frame (2.75), holds a beat, then is let go
// and snaps back to the even split, a hair past the middle, and settles. Its
// ends ride the frame's straight top and bottom edges the whole way.
//
// Told apart from table (a divider dragged right a whole column and dragged
// back, in-outs both ways, no overshoot) and sidebar (a drawer opening right
// with an ease-out): this one goes left, and the return is a release, gathering
// speed into the centre like a split view snapping back to half and half.
//
// Timing: the drag is an in-out; the hold lets the uneven split read; the
// snap back is an ease-in that overshoots by a fifth of a unit, and the last
// leg eases onto the static frame, so a loop repeats with no seam.
const DRAG: CubicBezier = [0.6, 0, 0.3, 1];
const HOLD: CubicBezier = [0, 0, 1, 1];
const SNAP: CubicBezier = [0.55, 0, 0.85, 0.55];
const SETTLE: CubicBezier = [0.3, 0.7, 0.3, 1];

const motion: IconMotionFile = {
  parts: {
    divider: { pivot: [12, 12] },
  },
  steps: [
    [
      {
        part: "divider",
        keyframes: { x: [0, -2.75, -2.75, 0.2, 0] },
        times: [0, 0.38, 0.52, 0.8, 1],
        ease: [DRAG, HOLD, SNAP, SETTLE],
        duration: 0.8,
      },
    ],
  ],
  // At 2 the divider reaches x 6.5, still on the frame's straight edges (the
  // corners' curves start at 5.75).
  intensity: { min: 0.5, max: 2 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
