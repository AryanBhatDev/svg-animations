import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// repeat: the loop goes round again. Both arrows (one path) are the actor;
// there is no stage. They chase each other clockwise, the way their heads
// point, half a turn about the loop's centre, [12, 12], so each lands where
// the other started. A repeat is driven, like refresh-cw: it winds up and
// brakes to a stop, so the turn eases in and out.
//
// The lower arrow is the upper turned 180° (exact on the 0.05 grid), so the
// half turn lands on a frame identical to the static art and a loop keeps
// going half a turn at a time with no seam. Every point of the art lies within
// 10 units of the centre, so mid-turn the loop, standing on end, stays inside
// the box. A turn never scales, so there is no Intensity dial.
const DRIVEN: CubicBezier = [0.65, 0, 0.35, 1];

const motion: IconMotionFile = {
  parts: {
    arrows: { pivot: [12, 12], symmetry: 2 },
  },
  steps: [[{ part: "arrows", keyframes: { turn: [0, 1 / 2] }, duration: 0.85, ease: DRIVEN }]],
  seamless: true,
  dials: { intensity: false, loop: true },
};

export default motion;
