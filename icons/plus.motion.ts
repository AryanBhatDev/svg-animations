import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// plus: the plus turns as something is added. The whole plus is the actor;
// there is no stage. It turns a quarter turn clockwise about its centre,
// [12, 12], like a knob being wound up by one.
//
// A wound turn starts from standstill and brakes to a stop, so it eases in and
// out. The plus is one path of four arms drawn out from the centre in clockwise
// order, so it is exactly four-fold symmetric, down to where each arm starts: a
// quarter turn lands on a frame identical to the static art and a loop keeps
// turning with no seam. A turn never scales, so there is no Intensity dial.
const WIND: CubicBezier = [0.6, 0, 0.3, 1];

const motion: IconMotionFile = {
  parts: {
    plus: { pivot: [12, 12], symmetry: 4 },
  },
  steps: [[{ part: "plus", keyframes: { turn: [0, 1 / 4] }, duration: 0.65, ease: WIND }]],
  seamless: true,
  dials: { intensity: false, loop: true },
};

export default motion;
