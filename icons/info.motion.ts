import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// info: here is a detail worth a look. The dot of the i is the actor: it
// bounces once on the stem, popping up a unit and a half, dropping back past
// its place towards the stem by half a unit, and springing up onto rest. The
// ring and the stem are the stage and hold still (they are not parts).
//
// Timing: the pop leaves fast and slows at the top; the fall accelerates into
// the bounce (an ease-in); the spring back eases out onto the static frame,
// so a loop repeats with no seam.
const UP: CubicBezier = [0.2, 0.8, 0.35, 1];
const FALL: CubicBezier = [0.55, 0, 0.85, 0.45];
const SETTLE: CubicBezier = [0.3, 0.7, 0.3, 1];

const motion: IconMotionFile = {
  parts: {
    dot: { pivot: [12, 8] },
  },
  steps: [
    [
      {
        part: "dot",
        keyframes: { y: [0, -1.5, 0.5, 0] },
        times: [0, 0.4, 0.7, 1],
        ease: [UP, FALL, SETTLE],
        duration: 0.65,
      },
    ],
  ],
  // At 1.5 the dot (stroke included) rises to within a unit of the ring and
  // dips to within three quarters of a unit of the stem.
  intensity: { min: 0.5, max: 1.5 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
