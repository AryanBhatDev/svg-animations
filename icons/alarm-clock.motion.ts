import type { CubicBezier } from "@/lib/engine";
import { SWING_EASE } from "@/lib/engine/runtime-constants.generated";
import type { IconMotionFile } from "@/lib/icons/source";

// alarm-clock: it rings. The whole clock (face, hands, bells and legs, one
// part) is the actor; there is no stage. A ringing alarm clock is shaken by
// its own hammer: it rattles side to side about the middle of its face
// ([12, 13]), fast and at a steady pitch while it rings, then dies away onto
// its feet.
//
// Told apart from bell (one slow, decaying swing from the crown) by the rate:
// ten short legs at an even, buzzing amplitude, and by the pivot, the face's
// centre, so the clock jitters in place instead of swinging.
//
// Timing: even legs (a rattle keeps its pitch), the first struck from rest (an
// ease-out), every later one a sine in-out, the last easing onto the static
// frame, so a loop repeats with no seam.
const STRUCK: CubicBezier = [0.61, 1, 0.88, 1];
const rotate = [0, 6, -6, 6, -6, 6, -6, 5, -4, 2, 0];
const times = rotate.map((_, i) => i / (rotate.length - 1));
const ease = [STRUCK, ...Array.from({ length: rotate.length - 2 }, () => SWING_EASE)];

const motion: IconMotionFile = {
  parts: {
    clock: { pivot: [12, 13] },
  },
  steps: [[{ part: "clock", keyframes: { rotate }, times, ease, duration: 0.8 }]],
  // Past 1.5 the bells' caps would leave the 24×24 box.
  intensity: { min: 0.5, max: 1.5 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
