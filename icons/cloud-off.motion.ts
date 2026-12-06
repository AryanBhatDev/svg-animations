import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// cloud-off: the cloud is out of reach. The cloud (cloud's outline, verbatim,
// one part) is the actor; eye-off's slash, drawn on top, is the stage and holds
// still. An off icon is the thing stopped (motion brief rule 9): cloud drifts
// level on the wind; this one has lost its lift. It sags a unit, heavily,
// hangs there a beat, then is drawn back up a hair past its spot and settles,
// still under the slash. A translate only, so no stroke changes weight.
//
// Timing: a slow in-out sag that arrives softly (a weight sinking, not a
// fall), a hold, an in-out return and a settle onto the static frame, so a
// loop sags again with no seam.
const SAG: CubicBezier = [0.5, 0, 0.3, 1];
const RISE: CubicBezier = [0.45, 0, 0.35, 1];
const SETTLE: CubicBezier = [0.3, 0.7, 0.3, 1];

const motion: IconMotionFile = {
  parts: {
    cloud: { pivot: [12, 18.25] },
  },
  steps: [
    [
      {
        part: "cloud",
        keyframes: { y: [0, 1, 1, -0.12, 0] },
        times: [0, 0.4, 0.55, 0.86, 1],
        ease: [SAG, RISE, RISE, SETTLE],
        duration: 0.9,
      },
    ],
  ],
  // At 2 the cloud sags 2: its base (stroke included) is 3 inside the box.
  intensity: { min: 0.5, max: 2 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
