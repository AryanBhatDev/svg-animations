import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// crosshair: it takes aim. The reticle (the ring and its four ticks, one
// part) is the actor; the dot at its centre is the point aimed at, the stage,
// and holds still. The reticle hunts off the point, up and to the left, sweeps
// across past it to the right, then swings back and locks onto it with a
// hair of overshoot, settling exactly centred. A translate only, so no
// stroke changes weight.
//
// Told from target (its rings close in on the bullseye), scan-face (the
// corners close in and hold) and search (the glass sweeps left and right):
// the whole reticle wanders in a loop over the point and snaps onto it.
//
// Timing: the hunt is a pair of in-out sweeps (a hand moving a sight slows
// at each turn), the lock a quick ease-out onto the point, and the last leg
// eases onto the static frame, so a loop hunts again with no seam.
const SWEEP: CubicBezier = [0.45, 0, 0.55, 1];
const LOCK: CubicBezier = [0.2, 0.8, 0.3, 1];
const SETTLE: CubicBezier = [0.3, 0.6, 0.35, 1];

const motion: IconMotionFile = {
  parts: {
    reticle: { pivot: [12, 12] },
  },
  steps: [
    [
      {
        part: "reticle",
        keyframes: { x: [0, -1, 0.9, -0.12, 0], y: [0, -0.8, -0.4, 0.06, 0] },
        times: [0, 0.28, 0.58, 0.82, 1],
        ease: [SWEEP, SWEEP, LOCK, SETTLE],
        duration: 0.8,
      },
    ],
  ],
  // At 1.5 the left tick's cap is half a unit inside the left edge.
  intensity: { min: 0.5, max: 1.5 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
