import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// smile: a laugh. The face (ring, eyes and mouth, one part) is the actor.
// It tips back to one side about its centre [12, 12], the way a head goes
// back in a laugh, and bobs twice while it is tipped, two chuckles, then
// comes upright and settles. Turning about the centre leaves the ring where
// it is, so the tilt shows in the eyes and mouth, and the bob lifts the
// whole face. Translate and turn only, so no stroke changes weight.
//
// Timing: each chuckle lifts fast (an impulse) and drops back (ease-in);
// the return upright is an in-out with a small overshoot, and the settle
// eases onto the static frame, so a loop repeats with no seam.
const HOP: CubicBezier = [0.2, 0.8, 0.4, 1];
const DROP: CubicBezier = [0.5, 0, 0.8, 0.6];
const BACK: CubicBezier = [0.45, 0, 0.55, 1];
const SETTLE: CubicBezier = [0.3, 0.6, 0.3, 1];

const motion: IconMotionFile = {
  parts: {
    face: { pivot: [12, 12] },
  },
  steps: [
    [
      {
        part: "face",
        keyframes: { rotate: [0, -9, -7, -8.5, 1, 0], y: [0, -0.7, 0.1, -0.5, 0, 0] },
        times: [0, 0.2, 0.38, 0.56, 0.84, 1],
        ease: [HOP, DROP, HOP, BACK, SETTLE],
        duration: 0.85,
      },
    ],
  ],
  // At 1.6 the face lifts 1.1 (the ring's top stroke stays inside the box)
  // and tips about 14°.
  intensity: { min: 0.5, max: 1.6 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
