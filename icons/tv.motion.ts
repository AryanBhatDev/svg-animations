import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// tv: it switches on. The picture tube's screen (the inner rounded rect) is
// the actor; the cabinet and the antenna are the stage and hold still. As the
// set comes on the screen draws in a hair, then bulges forward out of the
// cabinet (a uniform scale about its centre, so it reads as coming towards
// you) and settles back flat, the thump of an old tube warming up. The
// scale is small (5%), so the stroke's weight barely changes and the gap to
// the cabinet never closes.
//
// Told from monitor (the screen rises on its stand): this screen stays in
// place and swells towards you.
//
// Timing: an in-out draw-in, an impulse bulge, an in-out fall a touch past
// rest and a settle onto the static frame, so a loop repeats with no seam.
const GATHER: CubicBezier = [0.45, 0, 0.55, 1];
const BULGE: CubicBezier = [0.16, 1, 0.3, 1];
const BACK: CubicBezier = [0.45, 0, 0.55, 1];
const SETTLE: CubicBezier = [0.3, 0.7, 0.3, 1];

const motion: IconMotionFile = {
  parts: {
    screen: { pivot: [12, 13.5] },
  },
  steps: [
    [
      {
        part: "screen",
        keyframes: { scale: [1, 0.97, 1.05, 0.99, 1] },
        times: [0, 0.2, 0.5, 0.78, 1],
        ease: [GATHER, BULGE, BACK, SETTLE],
        duration: 0.7,
      },
    ],
  ],
  // At 1.6 the screen's sides (stroke included) stay over half a unit inside
  // the cabinet's.
  intensity: { min: 0.5, max: 1.6 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
