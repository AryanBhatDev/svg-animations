import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// calendar: a day turns. The page of days (the dots) is the actor; the frame,
// the binding line and the two rings are the stage and hold still (they are
// not parts). The page hangs from just under the binding ([12, 11.25]), so
// seen face on, turning it over the rings is a scaleY through that edge: the
// days fold up to edge-on against the binding, and the next page falls back
// down, stretching a touch past its length and landing. The frame stays whole
// throughout, so the icon never reads as a calendar that vanishes.
//
// Timing: flicked up (fast, slowing as it reaches the binding), then dropped:
// the fall accelerates down to full length, a small give (1.08) and an
// eased settle onto the static frame, so a loop repeats with no seam. A turn
// cannot be done halfway (short of edge-on no page turns), so intensity is
// fixed.
const FLICK: CubicBezier = [0.25, 0.8, 0.35, 1];
const DROP: CubicBezier = [0.55, 0, 0.8, 0.6];
const SETTLE: CubicBezier = [0.3, 0.6, 0.3, 1];

const motion: IconMotionFile = {
  parts: {
    days: { pivot: [12, 11.25] },
  },
  steps: [
    [
      {
        part: "days",
        keyframes: { scaleY: [1, 0.06, 1.08, 1] },
        times: [0, 0.38, 0.75, 1],
        ease: [FLICK, DROP, SETTLE],
        duration: 0.75,
      },
    ],
  ],
  seamless: true,
  dials: { intensity: false, loop: true },
};

export default motion;
