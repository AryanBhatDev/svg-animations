import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// loader: it is working. The eight spokes (one path) are the actor; they turn
// clockwise one spoke's step, an eighth of a turn, about the centre, [12, 12].
// Each step winds up and brakes, so a looping loader ticks round like a
// spinner, one spoke at a time.
//
// The radii put the diagonal spokes' ends on the 0.05 grid to within 0.003,
// so the outline is eight-fold symmetric: an eighth turn lands on a frame
// identical to the static art, and the part is then put back at 0°. Each spoke
// is drawn from its inner end out, so no subpath starts on an extreme of the
// outline (the frame e2e's arclength samples stay in step). A turn never
// scales, so there is no Intensity dial.
const DRIVEN: CubicBezier = [0.65, 0, 0.35, 1];

const motion: IconMotionFile = {
  parts: {
    spokes: { pivot: [12, 12], symmetry: 8 },
  },
  steps: [[{ part: "spokes", keyframes: { turn: [0, 1 / 8] }, duration: 0.5, ease: DRIVEN }]],
  seamless: true,
  dials: { intensity: false, loop: true },
};

export default motion;
