import type { CubicBezier } from "@/lib/engine";
import { SWING_EASE } from "@/lib/engine/runtime-constants.generated";
import type { IconMotionFile } from "@/lib/icons/source";

// plug: it is plugged in. The plug (its two prongs, body and a cord stub, one
// part) is the actor; the socket's plate above it and the cord below are the
// stage and hold still. The cord stub runs on into the static cord and overlaps
// it by 2.5 at rest, so the cord stays one unbroken line while the plug moves
// (same-colour overlap is invisible). The plug pushes up until its prongs meet
// the plate, holds there, pulls back out a hair past rest and settles. A
// translate only, so no stroke changes weight.
//
// Timing: an ease-in push (it arrives with a little speed, the click of going
// in), a short hold, an in-out pull and a settle onto the static frame, so a
// loop repeats with no seam.
const PUSH: CubicBezier = [0.55, 0, 0.75, 0.6];
const HOLD: CubicBezier = [0, 0, 1, 1];
const PULL: CubicBezier = [0.45, 0, 0.35, 1];

const motion: IconMotionFile = {
  parts: {
    plug: { pivot: [12, 9.5] },
  },
  steps: [
    [
      {
        part: "plug",
        keyframes: { y: [0, -2.5, -2.5, 0.15, 0] },
        times: [0, 0.34, 0.5, 0.84, 1],
        ease: [PUSH, HOLD, PULL, SWING_EASE],
        duration: 0.8,
      },
    ],
  ],
  // At 1.3 the prongs push 3.25, their caps at the plate's top edge,
  // and the cord stub still overlaps the static cord.
  intensity: { min: 0.5, max: 1.3 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
