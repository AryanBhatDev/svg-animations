import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// megaphone: it calls out. The whole megaphone is the actor (one part: horn,
// body and grip); there is no stage, the hand holding it is implied at the
// grip. Someone calling through a megaphone draws a breath, then thrusts it
// forward and up at the crowd on the shout: it eases back a touch, punches
// forward with a small lift of the bell (a turn about the grip, so the bell
// rises while the grip stays put), recoils a little and settles.
//
// Timing: an in-out draw back, a steep ease-out thrust (the shout), an
// in-out recoil past rest and an ease-out settle onto the static frame, so a
// loop repeats with no seam.
const BREATH: CubicBezier = [0.45, 0, 0.55, 1];
const SHOUT: CubicBezier = [0.16, 1, 0.3, 1];
const SETTLE: CubicBezier = [0.22, 1, 0.36, 1];
const times = [0, 0.18, 0.45, 0.75, 1];
const ease = [BREATH, SHOUT, BREATH, SETTLE];

const motion: IconMotionFile = {
  parts: {
    megaphone: { pivot: [8.9, 18.5] },
  },
  steps: [
    [
      {
        part: "megaphone",
        keyframes: { x: [0, -0.4, 1.25, -0.15, 0], rotate: [0, 1, -4, 0.5, 0] },
        times,
        ease,
        duration: 0.75,
      },
    ],
  ],
  // At 1.5 the bell's rim (lifted 6° and pushed 1.9 forward) stays inside the box.
  intensity: { min: 0.5, max: 1.5 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
