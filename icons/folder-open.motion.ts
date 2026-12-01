import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// folder-open: it opens further. The front panel's top (its top edge, its
// top corners and the upper half of both slanted sides) is the actor; the
// back (tab and outline) and the front's bottom (bottom edge and the lower
// half of both sides) are the stage and hold still. The front is hinged
// along the bottom edge; tipping it further open lowers its top edge, which
// slides down along the front's own slanted sides (16 across for every 35
// down), so the sides' moving and static halves overlap and the panel just
// gets shallower. It hangs a beat, swings back a hair past rest and settles.
// Only translates, so no stroke changes weight.
//
// Timing: the front tips open (fast, slowing as it opens), hangs, swings
// back, and the last leg eases onto the static frame, so a loop repeats
// with no seam.
const OPEN: CubicBezier = [0.25, 0.8, 0.35, 1];
const HANG: CubicBezier = [0.4, 0, 0.6, 1];
const SHUT: CubicBezier = [0.55, 0, 0.75, 0.6];
const SETTLE: CubicBezier = [0.3, 0.7, 0.3, 1];
const drop = [0, 1, 1.05, -0.1, 0];

const motion: IconMotionFile = {
  parts: {
    front: { pivot: [12, 19.75] },
  },
  steps: [
    [
      {
        part: "front",
        keyframes: { x: drop.map((d) => (-d * 16) / 35), y: drop },
        times: [0, 0.32, 0.5, 0.82, 1],
        ease: [OPEN, HANG, SHUT, SETTLE],
        duration: 0.75,
      },
    ],
  ],
  // At 1.4 the top edge drops ~1.5, the most before it parts from the end of
  // the back's right side (which stops on it at rest), and the sides' halves
  // still overlap.
  intensity: { min: 0.5, max: 1.4 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
