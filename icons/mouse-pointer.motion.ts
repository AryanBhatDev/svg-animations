import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// mouse-pointer: it clicks. The pointer (arrow and tail, one part) is the
// actor; there is no stage. It taps forward along its own heading, up and to
// the left the way its tip points, holds for an instant as if the button is
// down, and lets go back past rest a hair before settling. A translate only,
// so no stroke changes weight. Unlike navigation's push (a gather, then a long
// drive) the click is short and sharp: no wind-up, a quick press, a release.
//
// Timing: the press is an impulse (fast, stopping dead at its furthest); a
// short hold; the release is an in-out that overshoots a hair; the last leg
// eases onto the static frame, so a loop clicks again with no seam.
const PRESS: CubicBezier = [0.2, 0.9, 0.3, 1];
const RELEASE: CubicBezier = [0.45, 0, 0.55, 1];
const SETTLE: CubicBezier = [0.3, 0.6, 0.35, 1];
const HOLD: CubicBezier = [0, 0, 1, 1];

// Along the tip's diagonal: x and y move together, d / √2 each.
const d = [0, 1, 1, -0.12, 0].map((v) => +(-v / Math.SQRT2).toFixed(4));

const motion: IconMotionFile = {
  parts: {
    pointer: { pivot: [4.75, 4.75] },
  },
  steps: [
    [
      {
        part: "pointer",
        keyframes: { x: d, y: d },
        times: [0, 0.22, 0.4, 0.78, 1],
        ease: [PRESS, HOLD, RELEASE, SETTLE],
        duration: 0.55,
      },
    ],
  ],
  // At 2.5 the tip's cap (moved 1.77 up and left) stays 2.2 inside the box.
  intensity: { min: 0.5, max: 2.5 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
