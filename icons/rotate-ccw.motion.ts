import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// rotate-ccw: it turns back, a reset. The arrow (arc and head, one path) is
// the actor; there is no stage. It turns a quarter turn counter-clockwise, the
// way its head points, about the arc's centre, [12, 12], holds there a beat,
// and eases back to where it started: the dial wound back to zero.
//
// Timing: the wind back is driven and coasts to a stop (an ease-out), the
// hold drifts a few degrees, and the return is an in-out that eases onto the
// static frame, so a loop repeats with no seam. Every point of the arrow lies
// within 10.6 of the pivot, so no angle carries it out of the box.
const WIND: CubicBezier = [0.3, 0.1, 0.2, 1];
const HOLD: CubicBezier = [0.4, 0, 0.6, 1];
const RETURN: CubicBezier = [0.5, 0, 0.3, 1];

const motion: IconMotionFile = {
  parts: {
    arrow: { pivot: [12, 12] },
  },
  steps: [
    [
      {
        part: "arrow",
        keyframes: { rotate: [0, -90, -84, 0] },
        times: [0, 0.42, 0.58, 1],
        ease: [WIND, HOLD, RETURN],
        duration: 0.85,
      },
    ],
  ],
  // The arrow stays inside the box at any angle; past 1.5 the wind back
  // would be more than a third of a turn and stop reading as a reset.
  intensity: { min: 0.5, max: 1.5 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
