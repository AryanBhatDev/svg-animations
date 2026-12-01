import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// sun: it shines. The eight rays (one path) are the actor; the disc is the
// stage and holds still. The rays turn clockwise one ray's step, an eighth of
// a turn, about the disc's centre, [12, 12], and land where the next ray was.
// The turn winds up and eases to a stop.
//
// The radii put the diagonal rays' ends on the 0.05 grid to within 0.003, so
// the rays are eight-fold symmetric: an eighth turn lands on a frame identical
// to the static art, and the part is then put back at 0°. Each ray runs out
// from its inner end and back again (it renders as one stroke), so its outer
// tip sits mid-subpath and the frame e2e's arclength samples meet every tip
// the same way, before and after the turn. A loop keeps turning a ray at a time with no seam. A turn never scales, so
// there is no Intensity dial.
const DRIVEN: CubicBezier = [0.6, 0, 0.3, 1];

const motion: IconMotionFile = {
  parts: {
    rays: { pivot: [12, 12], symmetry: 8 },
  },
  steps: [[{ part: "rays", keyframes: { turn: [0, 1 / 8] }, duration: 0.7, ease: DRIVEN }]],
  seamless: true,
  dials: { intensity: false, loop: true },
};

export default motion;
