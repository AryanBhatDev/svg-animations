import type { CubicBezier } from "@/lib/engine";
import { SWING_EASE } from "@/lib/engine/runtime-constants.generated";
import type { IconMotionFile } from "@/lib/icons/source";

// cookie: a cookie stood on its edge wobbles. The cookie (one part: the bitten
// round and its chips) is the actor; the floor under it is the stage, not
// drawn. A disc on its edge rocks by rolling: it turns about its centre and
// travels by the arc it rolls through (x = r·θ, r = 8.75), so its bottom
// stays planted on the floor rather than sliding. It rolls one way, back past
// rest, and dies away in smaller rocks, the bite and the chips turning with
// it so the roll reads. Turn and travel only, so no stroke changes weight.
//
// Told apart from moon (a slow cradle rock about a fixed point) and umbrella
// (rocks on its handle): the cookie rolls on its rim.
//
// Timing: the first roll is an impulse that brakes; each rock after it is a
// pendulum swing at an even period, and the last leg eases onto the static
// frame, so a loop repeats with no seam.
const PUSH: CubicBezier = [0.2, 0.8, 0.35, 1];
const R = 8.75;
const angles = [0, 9, -6, 3, -1, 0];
const travel = angles.map((a) => Math.round(((R * a * Math.PI) / 180) * 1000) / 1000);
const times = [0, 0.22, 0.46, 0.68, 0.86, 1];
const ease = [PUSH, SWING_EASE, SWING_EASE, SWING_EASE, SWING_EASE];

const motion: IconMotionFile = {
  parts: {
    cookie: { pivot: [12, 12] },
  },
  steps: [
    [
      {
        part: "cookie",
        keyframes: { rotate: angles, x: travel },
        times,
        ease,
        duration: 0.85,
      },
    ],
  ],
  // At 1.4 the first roll travels 1.92: the rim (stroke included) stays
  // inside the box's right side.
  intensity: { min: 0.5, max: 1.4 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
