import type { CubicBezier } from "@/lib/engine";
import { SWING_EASE } from "@/lib/engine/runtime-constants.generated";
import type { IconMotionFile } from "@/lib/icons/source";

// watch: a glance at the time. The whole watch (face, hands and strap, one
// part) is the actor; there is no stage. The wrist turns to bring the face
// round to the eye: the watch twists counter-clockwise about the face's
// centre ([12, 12]), holds there a moment as it is read, and turns back,
// overshooting a little and settling.
//
// Told apart from alarm-clock (a fast, even rattle) by its single twist and
// hold, and from clock, timer and history (the hands move, the case holds)
// because here the case moves and the hands ride along.
//
// Timing: the twist is quick and coasts (an ease-out), the hold drifts back a
// degree, the return swings past rest and settles onto the static frame, so a
// loop repeats with no seam. A strap is never stretched: it only turns.
const TWIST: CubicBezier = [0.3, 0.1, 0.2, 1];
const HOLD: CubicBezier = [0.4, 0, 0.6, 1];
const RETURN: CubicBezier = [0.5, 0, 0.4, 1];

const motion: IconMotionFile = {
  parts: {
    watch: { pivot: [12, 12] },
  },
  steps: [
    [
      {
        part: "watch",
        keyframes: { rotate: [0, -16, -14, 3, 0] },
        times: [0, 0.3, 0.5, 0.82, 1],
        ease: [TWIST, HOLD, RETURN, SWING_EASE],
        duration: 0.85,
      },
    ],
  ],
  // Every point of the watch lies within 10.6 of the pivot, so any angle
  // stays in the box; past 2 the twist would read as a spin, not a glance.
  intensity: { min: 0.5, max: 2 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
