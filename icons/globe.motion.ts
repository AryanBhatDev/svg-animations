import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// globe: the world turns. The grid (the meridian lens and the two parallels,
// one part) is the actor; the outline circle is the stage and holds still (a
// circle's turn is invisible anyway). The globe rolls clockwise half a turn
// about its centre, [12, 12], and the grid lands where it started: the lens
// onto itself, each parallel onto the other.
//
// Why a roll and not a spin on the axis: a meridian spinning round the axis
// changes shape (its ellipse narrows to a line and widens again), and the
// format can only do that by scaling the stroke, which would thin it to
// nothing as the meridian goes edge-on. A roll is a rigid turn, so every
// stroke keeps its weight.
//
// The grid is half-turn symmetric on the 0.05 grid. The lens starts at the
// top pole, so the turn maps its start onto its midpoint (the bottom pole);
// each parallel is drawn from its middle out and back, the second the first's
// image in the same order, so the frame e2e's arclength samples meet every
// end the same way before and after the turn. A turn never scales, so there
// is no Intensity dial; a loop rolls on half a turn at a time with no seam.
const DRIVEN: CubicBezier = [0.65, 0, 0.35, 1];

const motion: IconMotionFile = {
  parts: {
    grid: { pivot: [12, 12], symmetry: 2 },
  },
  steps: [[{ part: "grid", keyframes: { turn: [0, 1 / 2] }, duration: 0.8, ease: DRIVEN }]],
  seamless: true,
  dials: { intensity: false, loop: true },
};

export default motion;
