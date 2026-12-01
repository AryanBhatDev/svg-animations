import type { CubicBezier } from "@/lib/engine";
import { SWING_EASE } from "@/lib/engine/runtime-constants.generated";
import type { IconMotionFile } from "@/lib/icons/source";

// mail: the envelope opens. The flap is the actor; the envelope body is the
// stage and holds still. The flap swings open on its hinge along the top edge
// ([12, 6.5]): seen face on, that is the V folding up through edge-on (flat)
// until it stands above the envelope, then folding back down to close.
//
// Timing: the flap is flicked open (fast, slowing as it rises), held open a
// beat so the open envelope reads, then laid back down with an in-out onto the
// static frame, so a loop repeats with no seam.
const FLICK: CubicBezier = [0.25, 0.8, 0.35, 1];
const HOLD: CubicBezier = [0.4, 0, 0.6, 1];

const motion: IconMotionFile = {
  parts: {
    flap: { pivot: [12, 6.5] },
  },
  steps: [
    [
      {
        part: "flap",
        keyframes: { scaleY: [1, -0.5, -0.55, 1] },
        times: [0, 0.4, 0.58, 1],
        ease: [FLICK, HOLD, SWING_EASE],
        duration: 0.8,
      },
    ],
  ],
  // Under 0.8 the flap would not get past edge-on (it would not open); past
  // 1.2 its tip would leave the 24×24 box.
  intensity: { min: 0.8, max: 1.2 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
