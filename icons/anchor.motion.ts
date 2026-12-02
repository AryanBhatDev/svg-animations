import type { CubicBezier } from "@/lib/engine";
import { SWING_EASE } from "@/lib/engine/runtime-constants.generated";
import type { IconMotionFile } from "@/lib/icons/source";

// anchor: it hangs and swings. The whole anchor (ring, shank, stock and
// arms, one part) is the actor; there is no stage. It swings about the centre
// of its ring, [12, 5], as if hung from a rope through it: the ring is a
// circle about its own centre, so it stays put while the shank and arms
// swing beneath it.
//
// An anchor is heavy, so the swing is small and slow: 5°, then less each way,
// dying away onto the static frame. Timing: a pendulum, so evenly spaced legs,
// a sine ease-out from the push and swing in-outs after. The swing ends at 0,
// so a loop repeats with no seam. A rotate only, so no stroke changes weight.
// Told from bell (a quick decaying ring with a clapper) and shirt (a lighter,
// wider sway from a hook): the whole weight swings about a ring.
const PUSH: CubicBezier = [0.33, 0.6, 0.6, 1];
const times = [0, 0.25, 0.5, 0.75, 1];

const motion: IconMotionFile = {
  parts: {
    anchor: { pivot: [12, 5] },
  },
  steps: [
    [
      {
        part: "anchor",
        keyframes: { rotate: [0, 5, -3.5, 1.5, 0] },
        times,
        ease: [PUSH, SWING_EASE, SWING_EASE, SWING_EASE],
        duration: 0.9,
      },
    ],
  ],
  // At 2 (a 10° swing) the arms' tips, 11.5 from the ring, stay well inside
  // the box.
  intensity: { min: 0.5, max: 2 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
