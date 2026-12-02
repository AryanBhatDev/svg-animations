import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// scissors: they snip. The two blades (each a finger ring and the blade it
// drives, one rigid piece) are the actors; there is no stage. Both turn about
// the screw where they cross ([12, 12]), the ring-and-blade pieces toward each
// other, so the blades close on the cut and the rings come together, then they
// spring open again past rest a hair and settle. The crossing stays on the
// pivot at every angle, so the back blade's gap stays where the front blade
// passes. Turns only, so no stroke changes weight.
//
// Timing: the snip is an ease-in that closes at speed and stops dead (the
// cut); the open is an ease-out, a touch wider than rest; the last leg eases
// onto the static frame, so a loop snips again with no seam.
const SNIP: CubicBezier = [0.55, 0, 0.85, 0.5];
const OPEN: CubicBezier = [0.2, 0.7, 0.35, 1];
const SETTLE: CubicBezier = [0.35, 0, 0.35, 1];

const times = [0, 0.36, 0.74, 1];
const ease = [SNIP, OPEN, SETTLE];
const close = [0, 14, -2, 0];

const motion: IconMotionFile = {
  parts: {
    back: { pivot: [12, 12] },
    front: { pivot: [12, 12] },
  },
  steps: [
    [
      { part: "back", keyframes: { rotate: close.map((v) => -v) }, times, ease, duration: 0.6 },
      { part: "front", keyframes: { rotate: close }, times, ease, duration: 0.6 },
    ],
  ],
  // At 1.4 the blades close to 50° apart and the rings' strokes stay apart.
  intensity: { min: 0.5, max: 1.4 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
