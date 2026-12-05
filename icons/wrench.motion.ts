import type { CubicBezier } from "@/lib/engine";
import { SWING_EASE } from "@/lib/engine/runtime-constants.generated";
import type { IconMotionFile } from "@/lib/icons/source";

// wrench: it tightens a bolt. The whole spanner (head and handle, one path) is
// the actor; it turns about the bolt its open jaw holds, the jaw's centre
// [15.75, 8.25], so the head turns in place and the handle sweeps. There is no
// stage: the bolt is implied by the pivot.
//
// The verb is one pull, clockwise (righty-tighty): the handle settles back a
// few degrees to take up the slack, is pulled 16° round against the bolt's
// resistance, holds at the end of the pull, and swings back to where it
// started, as a hand repositions a spanner for the next pull.
//
// Timing: the take-up is an in-out; the pull is driven and slows as the bolt
// bites (a firm ease-out); the return is a pendulum's in-out onto the static
// frame. The pose ends where it starts, so a loop keeps tightening with no
// seam.
const PULL: CubicBezier = [0.45, 0, 0.25, 1];

const motion: IconMotionFile = {
  parts: {
    wrench: { pivot: [15.75, 8.25] },
  },
  steps: [
    [
      {
        part: "wrench",
        keyframes: { rotate: [0, -3, 16, 16, 0] },
        times: [0, 0.15, 0.5, 0.62, 1],
        ease: [SWING_EASE, PULL, SWING_EASE, SWING_EASE],
        duration: 0.85,
      },
    ],
  ],
  // The box allows far more (the handle's sweep stays inside it); past 1.5 a
  // 24° pull stops reading as a spanner's short stroke.
  intensity: { min: 0.5, max: 1.5 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
