import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// watch: the hands go round. The case, the face and the strap are the stage
// and hold still; the two hands are the actors, both turning clockwise about
// the face's centre ([12, 12]), as when the watch is set and time is wound
// on: the long minute hand goes round twice while the short hour hand goes
// round once, so the two hands part, cross and meet again.
//
// Told apart from clock (only its minute hand sweeps once) by both hands
// moving at their own rates, and from alarm-clock (the case rattles) because
// here the case never moves.
//
// Timing: one driven wind, picking up from standstill and braking to a stop
// (an in-out), the same ease for both hands so they start and stop together.
// Whole turns end on the static frame exactly, so a loop repeats with no
// seam. A turn never scales, so there is no Intensity dial.
const WIND: CubicBezier = [0.55, 0, 0.35, 1];

const motion: IconMotionFile = {
  parts: {
    minute: { pivot: [12, 12] },
    hour: { pivot: [12, 12] },
  },
  steps: [
    [
      { part: "minute", keyframes: { turn: [0, 2] }, duration: 1.1, ease: WIND },
      { part: "hour", keyframes: { turn: [0, 1] }, duration: 1.1, ease: WIND },
    ],
  ],
  seamless: true,
  dials: { intensity: false, loop: true },
};

export default motion;
