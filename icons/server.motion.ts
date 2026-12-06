import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// server: it is working. The two status lights (one dot on each unit, one part
// each) are the actors; the two rack units and their drive slots are the
// stage and hold still. The lights blink off and on together, the heartbeat a
// rack shows while it serves: a hard switch, not a fade (the runtime has no
// opacity; a scale of 0 hides a dot and its stroke entirely, and the switch
// happens between two frames, so no stroke is ever seen at another weight).
//
// Timing: on for a beat, off, then on again for the rest of the cycle;
// duplicated times make each change an instant switch and the legs between
// them are holds. Each cycle starts and ends lit, so a loop blinks on with no
// seam.
const HOLD: CubicBezier = [0, 0, 1, 1];

const blink = (part: string) => ({
  part,
  keyframes: { scale: [1, 1, 0, 0, 1, 1] },
  times: [0, 0.2, 0.2, 0.55, 0.55, 1],
  ease: [HOLD, HOLD, HOLD, HOLD, HOLD],
  duration: 0.8,
});

const motion: IconMotionFile = {
  parts: {
    "light-top": { pivot: [6.75, 7.25] },
    "light-bottom": { pivot: [6.75, 16.75] },
  },
  steps: [[blink("light-top"), blink("light-bottom")]],
  seamless: true,
  // An on/off switch has no amplitude to scale.
  dials: { intensity: false, loop: true },
};

export default motion;
