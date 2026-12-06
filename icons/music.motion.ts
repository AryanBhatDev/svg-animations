import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// music: it plays. The beamed pair of notes is one actor (no stage); it sways
// left, then right, to a beat and comes back upright, rocking about the
// middle of its foot [12, 20], under the note heads, as if tapping time.
// Rotation only, so no stroke changes weight.
//
// Timing: each sway is one beat. Leaving rest it slows to its first lean (an
// ease-out), swings across as a pendulum (in-out), and eases back to upright,
// the static frame, so a loop repeats with no seam.
const LEAN: CubicBezier = [0.33, 1, 0.68, 1];
const SWAY: CubicBezier = [0.37, 0, 0.63, 1];
const HOME: CubicBezier = [0.3, 0.6, 0.4, 1];

const motion: IconMotionFile = {
  parts: {
    note: { pivot: [12, 20] },
  },
  steps: [
    [
      {
        part: "note",
        keyframes: { rotate: [0, -6, 6, 0] },
        times: [0, 0.25, 0.7, 1],
        ease: [LEAN, SWAY, HOME],
        duration: 0.9,
      },
    ],
  ],
  intensity: { min: 0.5, max: 1.5 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
