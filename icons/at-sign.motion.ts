import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// at-sign: it whirls round. The tail of the @ (the stem, the hook and the
// outer swirl, one path) is the actor; the inner ring is the stage and holds
// still. The tail spins one full turn clockwise about the centre, [12, 12].
// The ring is centred on the pivot and the stem runs tangent to it, so the
// stem stays on the ring the whole way round, and the outer swirl (r 8.75)
// never leaves its own circle.
//
// Timing: a driven turn: it winds up from standstill and brakes to a stop,
// so it eases in and out. A whole turn ends on the static frame exactly, so a
// loop repeats with no seam. A turn never scales, so there is no Intensity
// dial.
const DRIVEN: CubicBezier = [0.6, 0, 0.35, 1];

const motion: IconMotionFile = {
  parts: {
    tail: { pivot: [12, 12] },
  },
  steps: [[{ part: "tail", keyframes: { turn: [0, 1] }, duration: 0.9, ease: DRIVEN }]],
  seamless: true,
  dials: { intensity: false, loop: true },
};

export default motion;
