import type { CubicBezier } from "@/lib/engine";
import { SWING_EASE } from "@/lib/engine/runtime-constants.generated";
import type { IconMotionFile } from "@/lib/icons/source";

// handshake: the deal is shaken on. The clasped hands, cuffs and all, are one
// actor (one part) and there is no stage: they pump up once, down past rest,
// and settle level, as two people shake on it. Translation only, so no
// stroke changes weight.
//
// Told apart from hand (fingers wave) and the user icons (the head nods):
// the whole grip moves as one, up and down.
//
// Timing: the up stroke is an impulse that brakes; the down stroke and the
// small rebound are pendulum legs, the last easing onto the static frame, so
// a loop repeats with no seam.
const PUMP: CubicBezier = [0.2, 0.8, 0.35, 1];

const motion: IconMotionFile = {
  parts: {
    hands: { pivot: [12, 12] },
  },
  steps: [
    [
      {
        part: "hands",
        keyframes: { y: [0, -1.25, 1, -0.25, 0] },
        times: [0, 0.26, 0.6, 0.84, 1],
        ease: [PUMP, SWING_EASE, SWING_EASE, SWING_EASE],
        duration: 0.75,
      },
    ],
  ],
  // At 2 the grip travels 2.5 up and 2 down and stays inside the box.
  intensity: { min: 0.5, max: 2 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
