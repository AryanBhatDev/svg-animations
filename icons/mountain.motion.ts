import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// mountain: it is passed on a walk. The two peaks are the actors; the ground
// line is the stage and holds still. Seen as you walk, near things slip by
// faster than far ones: the small near peak slides 1.25 to the right along
// the ground, the tall far peak (with its snow line) only 0.5, so the valley
// between their feet opens a little, then both drift back and settle where
// they started. Their feet slide along the ground line (the near peak's right
// foot runs a quarter past its end). Translates only, so no stroke changes
// weight.
//
// The near peak moves right of the far one (never toward it), so the slopes
// never cross; the shift is the parallax of a walk to the left.
//
// Timing: a walk past is steady, so both legs are long in-outs, and the last
// eases onto the static frame, so a loop passes again with no seam.
const DRIFT: CubicBezier = [0.45, 0, 0.55, 1];
const SETTLE: CubicBezier = [0.35, 0, 0.3, 1];
const times = [0, 0.45, 1];
const ease = [DRIFT, SETTLE];

const motion: IconMotionFile = {
  parts: {
    far: { pivot: [8.75, 19.25] },
    near: { pivot: [18, 19.25] },
  },
  steps: [
    [
      { part: "far", keyframes: { x: [0, 0.5, 0] }, times, ease, duration: 0.9 },
      { part: "near", keyframes: { x: [0, 1.25, 0] }, times, ease, duration: 0.9 },
    ],
  ],
  // At 1.2 the near peak's right foot slides to 22.25, half a unit past the
  // ground line's end; its cap stays well inside the box.
  intensity: { min: 0.5, max: 1.2 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
