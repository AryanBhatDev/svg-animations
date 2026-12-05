import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// fan: the blades spin. The rotor (hub and three blades) is the actor; it
// turns clockwise, the way the blades sweep, about its axle at the centre,
// [12, 12]. A fan is driven by its motor: it spins up from standstill and
// coasts down, so one whole turn eases in and out.
//
// One full turn lands on the static art exactly, so a loop spins on a turn at
// a time with no seam. A turn never scales, so there is no Intensity dial.
const DRIVEN: CubicBezier = [0.6, 0, 0.3, 1];

const motion: IconMotionFile = {
  parts: {
    rotor: { pivot: [12, 12] },
  },
  steps: [[{ part: "rotor", keyframes: { turn: [0, 1] }, duration: 0.9, ease: DRIVEN }]],
  seamless: true,
  dials: { intensity: false, loop: true },
};

export default motion;
