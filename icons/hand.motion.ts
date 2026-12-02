import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// hand: it grabs. The four fingers are the actors; the palm and thumb are the
// stage and hold still. Seen from the back of the hand, a finger curling in
// toward the palm looks shorter, so each finger slides down into the palm (its
// sides run on into the palm's, so the outline stays whole), index first and
// the others a beat after in turn, the way a hand closes, holds the grip for
// an instant, and opens again past rest a hair before settling. Translates
// only, so no stroke changes weight.
//
// Timing: the close is an ease-out squeeze; a short hold; the open is an
// in-out with a small overshoot and the last leg eases onto the static frame,
// so a loop grabs again with no seam. The stagger is short (0.04 s a finger)
// so the four read as one hand closing, not four moves.
const CLOSE: CubicBezier = [0.25, 0.8, 0.35, 1];
const HOLD: CubicBezier = [0, 0, 1, 1];
const OPEN: CubicBezier = [0.45, 0, 0.55, 1];
const SETTLE: CubicBezier = [0.3, 0.6, 0.35, 1];

const curl = (depth: number, delay: number) => ({
  keyframes: { y: [0, depth, depth, -0.1 * depth, 0] },
  times: [0, 0.32, 0.46, 0.8, 1],
  ease: [CLOSE, HOLD, OPEN, SETTLE],
  duration: 0.62,
  delay,
});

const motion: IconMotionFile = {
  parts: {
    index: { pivot: [9.5, 12] },
    middle: { pivot: [12.5, 12] },
    ring: { pivot: [15.5, 12] },
    pinky: { pivot: [18.5, 12] },
  },
  steps: [
    [
      { part: "index", ...curl(1.25, 0) },
      { part: "middle", ...curl(1.5, 0.04) },
      { part: "ring", ...curl(1.4, 0.08) },
      { part: "pinky", ...curl(1.1, 0.12) },
    ],
  ],
  // At 2 the shortest finger (the pinky, curled 2.2) still stands 1.3 above
  // the palm's top.
  intensity: { min: 0.5, max: 2 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
