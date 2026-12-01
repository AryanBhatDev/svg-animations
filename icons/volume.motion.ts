import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// volume: sound goes out. The two sound waves are the actors; the speaker is
// the stage and holds still. The waves push outward (right, away from the
// speaker cone) and settle back: the inner wave first, the outer a beat later
// and a little further, so the push ripples out as sound travels. Pure
// translation, so the arcs keep their weight; the inner wave stays well clear
// of the outer.
//
// Timing: an ease-out push (the speaker's impulse), an in-out return a touch
// past rest and a settle onto the static frame, so a loop repeats with no
// seam.
const PUSH: CubicBezier = [0.16, 1, 0.3, 1];
const RETURN: CubicBezier = [0.45, 0, 0.55, 1];
const SETTLE: CubicBezier = [0.3, 0.7, 0.3, 1];
const times = [0, 0.3, 0.75, 1];
const ease = [PUSH, RETURN, SETTLE];

const motion: IconMotionFile = {
  parts: {
    inner: { pivot: [14.85, 12] },
    outer: { pivot: [17.3, 12] },
  },
  steps: [
    [
      { part: "inner", keyframes: { x: [0, 0.75, -0.1, 0] }, times, ease, duration: 0.65 },
      { part: "outer", keyframes: { x: [0, 1.25, -0.15, 0] }, times, ease, duration: 0.65, delay: 0.08 },
    ],
  ],
  intensity: { min: 0.5, max: 2 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
