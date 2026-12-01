import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// refresh-cw: the arrows go round. Both arrows (one path) are the actor; they
// turn clockwise, the way their heads point, about the circle's centre,
// [12, 12]. A refresh is driven: it winds up and brakes to a stop, so the turn
// eases in and out.
//
// The second arrow is the first turned 180° (exact on the 0.05 grid), so a
// half turn lands on a frame identical to the static art. Each arrow starts
// at its tail, which is no extreme of the outline, so the frame e2e's
// arclength samples measure the same extents after the turn. A loop keeps
// turning half a revolution at a time with no seam. A turn never scales, so
// there is no Intensity dial.
const DRIVEN: CubicBezier = [0.65, 0, 0.35, 1];

const motion: IconMotionFile = {
  parts: {
    arrows: { pivot: [12, 12], symmetry: 2 },
  },
  steps: [[{ part: "arrows", keyframes: { turn: [0, 1 / 2] }, duration: 0.8, ease: DRIVEN }]],
  seamless: true,
  dials: { intensity: false, loop: true },
};

export default motion;
