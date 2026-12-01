import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// percent: the ratio flips. The whole sign (slash and both circles, one part)
// is the actor; there is no stage. It turns a half turn clockwise about its
// centre, [12, 12]: the slash tilts round through upright and the two circles
// swap ends, top-left to bottom-right and back again in place.
//
// The sign is point-symmetric about [12, 12] (each circle is the other turned
// 180°, the slash maps onto itself), so a half turn lands on a frame identical
// to the static art and a loop keeps turning with no seam. Both circles are
// one path, so each shape's extents match the static art after the swap (as
// separate shapes, each circle would land where the other was). A driven turn winds
// up and brakes, so it eases in and out. A turn never scales, so there is no
// Intensity dial.
const DRIVEN: CubicBezier = [0.65, 0, 0.35, 1];

const motion: IconMotionFile = {
  parts: {
    sign: { pivot: [12, 12], symmetry: 2 },
  },
  steps: [[{ part: "sign", keyframes: { turn: [0, 1 / 2] }, duration: 0.8, ease: DRIVEN }]],
  seamless: true,
  dials: { intensity: false, loop: true },
};

export default motion;
