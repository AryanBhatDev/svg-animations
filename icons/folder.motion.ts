import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// folder: the folder opens. The front panel is the actor; the back (tab and
// outline) is the stage and holds still. The front is hinged along the
// folder's bottom edge; seen face on, tilting it open towards the viewer
// lowers its top edge (the line across the folder), which slides down the
// folder's sides and opens a gap to the back panel, then it tilts shut,
// taps a hair past closed against the back, and settles. Only the edge
// moves (no scale), so its stroke keeps its weight.
//
// Timing: the front tips open (fast, slowing as it opens), hangs a beat,
// swings shut, and the last leg eases onto the static frame, so a loop
// repeats with no seam.
const OPEN: CubicBezier = [0.25, 0.8, 0.35, 1];
const HANG: CubicBezier = [0.4, 0, 0.6, 1];
const SHUT: CubicBezier = [0.55, 0, 0.75, 0.6];
const SETTLE: CubicBezier = [0.3, 0.7, 0.3, 1];

const motion: IconMotionFile = {
  parts: {
    front: { pivot: [12, 19.75] },
  },
  steps: [
    [
      {
        part: "front",
        keyframes: { y: [0, 1.5, 1.6, -0.15, 0] },
        times: [0, 0.32, 0.5, 0.82, 1],
        ease: [OPEN, HANG, SHUT, SETTLE],
        duration: 0.75,
      },
    ],
  ],
  // At 2 the open front's edge sits 3.2 below rest, still well above the
  // folder's bottom; the tap past closed stays under the back's top line.
  intensity: { min: 0.5, max: 2 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
