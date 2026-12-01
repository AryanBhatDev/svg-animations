import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// more-horizontal: there is more here. The three dots are one actor and hop
// together: up a unit and a half, back down past their line by a fifth as they
// land, and settle, a small jump that says "something is waiting".
//
// Timing: the hop leaves fast and slows at the top (a throw against gravity);
// the fall accelerates into the landing (an ease-in); the small give after the
// landing eases out onto the static frame, so a loop repeats with no seam.
const UP: CubicBezier = [0.2, 0.8, 0.35, 1];
const FALL: CubicBezier = [0.55, 0, 0.85, 0.45];
const GIVE: CubicBezier = [0.3, 0.8, 0.4, 1];
const SETTLE: CubicBezier = [0.4, 0, 0.2, 1];

const motion: IconMotionFile = {
  parts: {
    dots: { pivot: [12, 13] },
  },
  steps: [
    [
      {
        part: "dots",
        keyframes: { y: [0, -1.5, 0, 0.2, 0] },
        times: [0, 0.4, 0.7, 0.82, 1],
        ease: [UP, FALL, GIVE, SETTLE],
        duration: 0.6,
      },
    ],
  ],
  // There is room to spare; at 2 the dots rise three units.
  intensity: { min: 0.5, max: 2 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
