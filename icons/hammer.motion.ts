import type { CubicBezier } from "@/lib/engine";
import { SWING_EASE } from "@/lib/engine/runtime-constants.generated";
import type { IconMotionFile } from "@/lib/icons/source";

// hammer: it strikes. The hammer (head and handle, one part) is the actor; it
// swings from the grip near the handle's end, [6.4, 17.3], where a wrist holds
// it. The static art is the moment of impact: the face square to the blow.
//
// The verb is one blow: the head is raised back 16° (counter-clockwise, away
// from its face), falls onto the nail, rebounds a hair off it and settles
// back onto the impact pose.
//
// Timing: the raise is an in-out, slowing at the top; the blow is an ease-in
// that is still fast when it lands (a fall into an impact); the rebound is a
// quick ease-out and the settle a pendulum's in-out onto the static frame.
// The swing returns to 0, so a loop keeps hammering with no seam.
const BLOW: CubicBezier = [0.55, 0, 0.9, 0.45];
const REBOUND: CubicBezier = [0.2, 0.8, 0.4, 1];

const motion: IconMotionFile = {
  parts: {
    hammer: { pivot: [6.4, 17.3] },
  },
  steps: [
    [
      {
        part: "hammer",
        keyframes: { rotate: [0, -16, 0, -2, 0] },
        times: [0, 0.45, 0.7, 0.84, 1],
        ease: [SWING_EASE, BLOW, REBOUND, SWING_EASE],
        duration: 0.8,
      },
    ],
  ],
  // Past 2 (a 32° raise) the blow outgrows a tap; by 3 a stroke leaves the box.
  intensity: { min: 0.5, max: 2 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
