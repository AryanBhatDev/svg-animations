import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// trash: a bin ready to take something. The lid (the rim line and its handle)
// is the actor: it tilts open on its hinge at the right end of the rim, its
// left edge rising, holds open for a beat, then swings shut onto the can. The
// can and its ribs are the stage and hold still (they are not parts).
//
// Timing: the lid flips open fast and slows at its widest; it hangs open a
// moment; the close is an in-out that eases onto the rim, so it lands without
// slamming and a loop repeats with no seam.
const OPEN: CubicBezier = [0.2, 0.85, 0.3, 1];
const CLOSE: CubicBezier = [0.45, 0, 0.2, 1];
const HOLD: CubicBezier = [0.4, 0, 0.6, 1];

const motion: IconMotionFile = {
  parts: {
    lid: { pivot: [20, 6.5] },
  },
  steps: [
    [
      {
        part: "lid",
        keyframes: { rotate: [0, 14, 13, 0] },
        times: [0, 0.35, 0.55, 1],
        ease: [OPEN, HOLD, CLOSE],
        duration: 0.75,
      },
    ],
  ],
  // Past 1.2 the open handle's corner (stroke included) would reach the top
  // of the 24×24 box.
  intensity: { min: 0.5, max: 1.2 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
