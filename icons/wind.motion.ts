import type { CubicBezier } from "@/lib/engine";
import { SWING_EASE } from "@/lib/engine/runtime-constants.generated";
import type { IconMotionFile } from "@/lib/icons/source";

// wind: a gust blows through. The three gust lines (each a straight run that
// curls at its downwind end, each its own part) are the actors; there is no
// stage. Each line is blown 1.5 along its own run, to the right, the way its
// curls point, and slides back, overshooting a hair and settling. The middle,
// longest line goes first and the top and bottom follow a beat later, so the
// gust passes through rather than the icon shifting as a block.
//
// Timing: a gust is an impulse, quick off the mark and coasting to a stop
// (an ease-out); the slide back is an in-out, then a small pendulum settle
// onto the static frame. Every track ends at rest, so a loop blows on with no
// seam. Told from cloud (one slow, even drift of the whole outline). A
// translate only, so no stroke changes weight.
const GUST: CubicBezier = [0.2, 0.8, 0.4, 1];
const BACK: CubicBezier = [0.45, 0, 0.55, 1];

const gust = (part: string, delay: number) => ({
  part,
  keyframes: { x: [0, 1.5, -0.15, 0] },
  times: [0, 0.35, 0.8, 1],
  ease: [GUST, BACK, SWING_EASE],
  duration: 0.7,
  delay,
});

const motion: IconMotionFile = {
  parts: {
    "gust-1": { pivot: [3, 8.25] },
    "gust-2": { pivot: [3, 12] },
    "gust-3": { pivot: [3, 15.75] },
  },
  steps: [[gust("gust-2", 0), gust("gust-1", 0.1), gust("gust-3", 0.16)]],
  // At 2.25 the middle line's curl (stroke included) is 0.38 inside the right
  // of the box.
  intensity: { min: 0.5, max: 2.25 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
