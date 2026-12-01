import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// home: coming home. The roof is the actor: it lifts a unit and a quarter off
// the walls and comes back down onto them, bobbing a fifth of a unit off them
// as it lands, then rests. The walls and the door are the stage and hold still
// (they are not parts).
//
// Timing: the lift coasts to a stop at its height; the drop accelerates under
// its own weight into the walls (an ease-in); the small rebound eases out onto
// the static frame, so a loop repeats with no seam.
const LIFT: CubicBezier = [0.2, 0.9, 0.3, 1];
const DROP: CubicBezier = [0.55, 0, 0.85, 0.45];
const BOB: CubicBezier = [0.3, 0.8, 0.4, 1];
const SETTLE: CubicBezier = [0.4, 0, 0.2, 1];

const motion: IconMotionFile = {
  parts: {
    roof: { pivot: [12, 7.6] },
  },
  steps: [
    [
      {
        part: "roof",
        keyframes: { y: [0, -1.25, 0, -0.2, 0] },
        times: [0, 0.4, 0.7, 0.85, 1],
        ease: [LIFT, DROP, BOB, SETTLE],
        duration: 0.7,
      },
    ],
  ],
  // At 2 the lifted ridge (stroke included) is still about three quarters of
  // a unit inside the top of the 24×24 box.
  intensity: { min: 0.5, max: 2 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
