import type { CubicBezier } from "@/lib/engine";
import { SWING_EASE } from "@/lib/engine/runtime-constants.generated";
import type { IconMotionFile } from "@/lib/icons/source";

// crown: it hops and lands askew. The crown (points and band, one part) is
// the actor. It hops up, tipping to the left as it rises, comes down on its
// left side, rocks the other way as the right side lands, and settles level.
// The tilt is about the band's centre [12, 19.75], so the band stays the
// line it sits on. Translate and turn only, so no stroke changes weight.
// Told from star (a scale pop and twist) and map-pin (a straight hop and
// bounce) by the askew landing.
//
// Timing: the hop is an impulse that slows at its top (an ease-out); the
// fall gathers speed into the landing (an ease-in); the rock is a pendulum
// leg and the last leg eases onto the static frame, so a loop hops again
// with no seam.
const HOP: CubicBezier = [0.2, 0.8, 0.35, 1];
const FALL: CubicBezier = [0.55, 0, 0.85, 0.45];
const times = [0, 0.36, 0.62, 0.82, 1];

const motion: IconMotionFile = {
  parts: {
    crown: { pivot: [12, 19.75] },
  },
  steps: [
    [
      {
        part: "crown",
        keyframes: { y: [0, -1.75, 0, -0.15, 0], rotate: [0, -7, 4, -1.25, 0] },
        times,
        ease: [HOP, FALL, SWING_EASE, SWING_EASE],
        duration: 0.75,
      },
    ],
  ],
  // At 1.5 the tipped left point (stroke included) stays inside the box's
  // left edge and the hopped top inside its top.
  intensity: { min: 0.5, max: 1.5 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
