import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// settings: the gear turns. The whole gear (teeth and hub) is the actor; it
// turns clockwise on its axle at the centre, [12, 12]. A gear is driven: it
// winds up from standstill and brakes to a stop, so the turn eases in and out.
//
// The eight teeth are drawn as one quarter repeated, so the outline is exactly
// four-fold symmetric: a quarter turn (two teeth) lands on a frame identical to
// the static art, and the part is then put back at 0°. A loop keeps turning a
// quarter at a time with no seam. A turn never scales, so there is no
// Intensity dial.
const DRIVEN: CubicBezier = [0.65, 0, 0.35, 1];

const motion: IconMotionFile = {
  parts: {
    gear: { pivot: [12, 12], symmetry: 4 },
  },
  steps: [[{ part: "gear", keyframes: { turn: [0, 1 / 4] }, duration: 0.8, ease: DRIVEN }]],
  seamless: true,
  dials: { intensity: false, loop: true },
};

export default motion;
