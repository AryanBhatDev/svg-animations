import type { CubicBezier } from "@/lib/engine";
import { SWING_EASE } from "@/lib/engine/runtime-constants.generated";
import type { IconMotionFile } from "@/lib/icons/source";

// building: it stretches up. The building is the actor, its ground line and
// door the stage (they hold still, on the ground). The stretch is drawn
// without scaling, which would thicken every horizontal stroke: the walls
// are split into collinear halves that overlap by three units at rest
// (same-colour overlap is invisible), the roof with the upper walls rises,
// and each row of windows rises in proportion to its height above the
// ground (roof 1, rows 0.77, 0.58, 0.39), so the facade stretches evenly.
// Translates only, so every stroke keeps its weight.
//
// Timing: an in-out stretch up, a squash back a hair past rest and a swing
// onto the static frame, so a loop repeats with no seam.
const STRETCH: CubicBezier = [0.45, 0, 0.25, 1];
const times = [0, 0.42, 0.76, 1];
const ease = [STRETCH, STRETCH, SWING_EASE];
const rise = (share: number) => [0, -1.25, 0.2, 0].map((v) => Math.round(v * share * 1000) / 1000);

const motion: IconMotionFile = {
  parts: {
    roof: { pivot: [12, 20.75] },
    top: { pivot: [12, 20.75] },
    middle: { pivot: [12, 20.75] },
    lower: { pivot: [12, 20.75] },
  },
  steps: [
    [
      { part: "roof", keyframes: { y: rise(1) }, times, ease, duration: 0.7 },
      { part: "top", keyframes: { y: rise(0.77) }, times, ease, duration: 0.7 },
      { part: "middle", keyframes: { y: rise(0.58) }, times, ease, duration: 0.7 },
      { part: "lower", keyframes: { y: rise(0.39) }, times, ease, duration: 0.7 },
    ],
  ],
  // At 1.6 the roof (stroke included) rises to a quarter unit inside the top
  // edge and the wall halves still overlap by a unit.
  intensity: { min: 0.5, max: 1.6 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
