import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// cloud: it drifts. The cloud (one closed outline: a flat base and three
// lobes) is the actor, carried on the wind: it drifts 1.25 to the right, level,
// and drifts back to where it hung. There is no impulse in a drift, so both
// legs are slow, even in-outs that start and stop gently; the end pose is the
// start pose, so a loop drifts on with no seam. A translate only, so no
// stroke changes weight.
const DRIFT: CubicBezier = [0.45, 0, 0.55, 1];

const motion: IconMotionFile = {
  parts: {
    cloud: { pivot: [12, 18.25] },
  },
  steps: [
    [
      {
        part: "cloud",
        keyframes: { x: [0, 1.25, 0] },
        times: [0, 0.5, 1],
        ease: [DRIFT, DRIFT],
        duration: 0.9,
      },
    ],
  ],
  // At 1.75 the drifted right lobe (stroke included) is six hundredths of a unit
  // inside the box.
  intensity: { min: 0.5, max: 1.75 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
