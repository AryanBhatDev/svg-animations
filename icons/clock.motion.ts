import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// clock: time passes. The minute hand is the actor: it sweeps one full turn
// clockwise about the centre ([12, 12]), an hour gone by. The face and the
// hour hand are the stage and hold still (they are not parts); the hour hand
// would move a twelfth, which a loop cannot repeat seamlessly, so it stays.
//
// Timing: a full turn, driven: it winds up from standstill and brakes to a
// stop at twelve, so it eases in and out. A whole turn ends on the static
// frame exactly, so a loop repeats with no seam. A turn never scales, so
// there is no Intensity dial.
const DRIVEN: CubicBezier = [0.6, 0, 0.35, 1];

const motion: IconMotionFile = {
  parts: {
    minute: { pivot: [12, 12] },
  },
  steps: [[{ part: "minute", keyframes: { turn: [0, 1] }, duration: 0.9, ease: DRIVEN }]],
  seamless: true,
  dials: { intensity: false, loop: true },
};

export default motion;
