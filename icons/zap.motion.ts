import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// zap: the bolt strikes. The bolt is the actor (one part, nothing else is
// drawn). It draws up a hair (the charge gathering), then strikes down the
// way it points, stops dead with a jolt that kicks it back up past rest, and
// settles. Pure translation, so the stroke keeps its weight.
//
// Timing: the gather is a short in-out; the strike falls with an ease-in and
// stops at full speed (the jolt); the kick back is an ease-out; the last leg
// settles onto the static frame, so a loop repeats with no seam.
const GATHER: CubicBezier = [0.45, 0, 0.55, 1];
const STRIKE: CubicBezier = [0.7, 0, 0.9, 0.6];
const KICK: CubicBezier = [0.16, 1, 0.3, 1];
const SETTLE: CubicBezier = [0.3, 0.7, 0.3, 1];

const motion: IconMotionFile = {
  parts: {
    bolt: { pivot: [12, 20.75] },
  },
  steps: [
    [
      {
        part: "bolt",
        keyframes: { y: [0, -0.5, 1.25, -0.3, 0] },
        times: [0, 0.22, 0.42, 0.66, 1],
        ease: [GATHER, STRIKE, KICK, SETTLE],
        duration: 0.6,
      },
    ],
  ],
  // At 1.6 the struck bottom tip (stroke included) reaches y 23.5.
  intensity: { min: 0.5, max: 1.6 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
