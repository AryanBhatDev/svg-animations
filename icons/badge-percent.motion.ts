import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// badge-percent: the seal turns. The scalloped badge (eight points, one
// path) is the actor; the percent sign inside is the stage and stays upright,
// so the badge reads as a sale seal turning behind its label. It turns one
// point, an eighth of a turn clockwise, about its centre [12, 12].
//
// The badge's cusps sit at (12 ± 3.15, 12 ± 7.6) and their mirrors across the
// diagonals; 7.6 / 3.15 is within 0.002 of 1 + √2, so the cusps form a regular
// octagon on the 0.05 grid and an eighth of a turn lands on a frame identical
// to the static art (the outline's box differs by under 0.01). A driven turn
// winds up and brakes, so it eases in and out; a loop steps on one point per
// cycle. A turn never scales, so there is no Intensity dial.
const DRIVEN: CubicBezier = [0.65, 0, 0.35, 1];

const motion: IconMotionFile = {
  parts: {
    badge: { pivot: [12, 12], symmetry: 8 },
  },
  steps: [[{ part: "badge", keyframes: { turn: [0, 1 / 8] }, duration: 0.7, ease: DRIVEN }]],
  seamless: true,
  dials: { intensity: false, loop: true },
};

export default motion;
