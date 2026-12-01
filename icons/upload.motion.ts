import type { CubicBezier } from "@/lib/engine";
import { SWING_EASE } from "@/lib/engine/runtime-constants.generated";
import type { IconMotionFile } from "@/lib/icons/source";

// upload: the arrow leaves the tray, upwards. The arrow is the actor: it dips
// a unit into the tray to gather itself, launches two units up the way it
// points, and comes back down to rest. The tray is the stage; it only reacts,
// lifting half a unit as the arrow leaves it and settling back, smaller and
// shorter than the launch (download's drop, turned round).
//
// Timing: the dip is an in-out; the launch is an impulse, fast off the tray
// and slowing at its height; the return is an in-out onto the static frame.
// The tray's lift starts on the launch (30% of the arrow's 0.65 s) and is over
// before the arrow is home, so a loop repeats with no seam.
const LAUNCH: CubicBezier = [0.2, 0.9, 0.3, 1];
const LIFT: CubicBezier = [0.3, 0.9, 0.5, 1];

const motion: IconMotionFile = {
  parts: {
    arrow: { pivot: [12, 9.5] },
    tray: { pivot: [12, 19.75] },
  },
  steps: [
    [
      {
        part: "arrow",
        keyframes: { y: [0, 1, -2, 0] },
        times: [0, 0.3, 0.6, 1],
        ease: [SWING_EASE, LAUNCH, SWING_EASE],
        duration: 0.65,
      },
      {
        part: "tray",
        keyframes: { y: [0, -0.5, 0] },
        times: [0, 0.35, 1],
        ease: [LIFT, SWING_EASE],
        duration: 0.3,
        delay: 0.2,
      },
    ],
  ],
  // Past 1.25 the launch would carry the arrow's tip out of the 24×24 box.
  intensity: { min: 0.5, max: 1.25 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
