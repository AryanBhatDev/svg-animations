import type { CubicBezier } from "@/lib/engine";
import { SWING_EASE } from "@/lib/engine/runtime-constants.generated";
import type { IconMotionFile } from "@/lib/icons/source";

// rocket: the engine fires. The exhaust is the actor: the centre flame and
// the two flank jets ignite as the rocket squats on its fins, burn long and
// flickering (centre and flanks out of step, as a flame licks) while the
// rocket hovers off the pad on the thrust, then die down as it settles back
// onto the static frame. The flames stretch from the nozzle ([12, 18.5]) and
// ride with the rocket (their y keys are the rocket's own), so they never
// leave it.
//
// Intensity is the burn: it scales how long the flames reach, and nothing
// else. The rocket's hop is `fixed` (the same at any intensity), so the dial
// reads as more or less thrust, not a higher jump.
//
// Timing: the whole 0.9 s the brief allows (its 400–900 ms cap), so the burn
// holds for about half a second at full flame: ignition and squat (0.09 s),
// lift-off gathering speed then slowing (two legs), three flicker legs while
// it hovers, and one in-out leg where the rocket lands and the flames die,
// easing onto rest so a loop fires again with no seam.
const times = [0, 0.1, 0.22, 0.34, 0.46, 0.58, 0.7, 1];
const RISE: CubicBezier = [0.45, 0, 0.85, 0.7];
const COAST: CubicBezier = [0.15, 0.3, 0.4, 1];
const ease = [SWING_EASE, RISE, COAST, SWING_EASE, SWING_EASE, SWING_EASE, SWING_EASE];
const y = [0, 0.3, -0.6, -1.1, -1.25, -1.2, -1, 0];
const duration = 0.9;

const motion: IconMotionFile = {
  parts: {
    rocket: { pivot: [12, 16] },
    flame: { pivot: [12, 18.5] },
    flank: { pivot: [12, 18.5] },
  },
  steps: [
    [
      { part: "rocket", keyframes: { y }, fixed: ["y"], times, ease, duration },
      { part: "flame", keyframes: { y, scaleY: [1, 1.3, 1.6, 1.8, 1.55, 1.8, 1.55, 1] }, fixed: ["y"], times, ease, duration },
      { part: "flank", keyframes: { y, scaleY: [1, 1.5, 2.2, 1.6, 2.3, 1.7, 2.1, 1] }, fixed: ["y"], times, ease, duration },
    ],
  ],
  // Past 1.25 the centre flame (its round cap stretches with it) would leave the bottom of the box.
  intensity: { min: 0.5, max: 1.25 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
