import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// map: the folded panels unfold a little and fold back. The middle panel and
// both folds are the stage and hold still; the two outer panels are the
// actors. Seen from the front, a panel opening flatter grows wider while its
// slanted top and bottom flatten. Each outer panel is three parts: its top
// and bottom edges stretch along x about their fold ends (a stretch nearly
// along their own length: at the widest the stroke is about 2% heavier, too
// little to see), and its outer edge slides out by exactly as much, so the
// corners stay joined on every frame. The upright edges only translate, so
// they keep their weight. The stretch would widen a slanted edge's outer
// round cap too, bulging it out past the corner, so each slanted edge stops a
// quarter unit short of its corner (on its own line, to the 0.05 grid): its
// widened cap stays inside the upright edge's round cap, which makes the
// corner on every frame.
//
// Timing: both panels open together (an in-out), hold open for a beat, fold
// back a hair past flat with the folds and settle onto the static frame, so
// a loop unfolds again with no seam.
const OPEN: CubicBezier = [0.45, 0, 0.3, 1];
const CLOSE: CubicBezier = [0.5, 0, 0.6, 1];
const SETTLE: CubicBezier = [0.3, 0.6, 0.35, 1];
const times = [0, 0.36, 0.5, 0.84, 1];
const ease = [OPEN, [0.45, 0, 0.55, 1] as CubicBezier, CLOSE, SETTLE];
const S = 0.15; // how much wider each outer panel opens
const W = 5.75; // each outer panel's width
const stretch = [1, 1 + S, 1 + S, 1 - S * 0.1, 1];
const slide = (sign: number) => stretch.map((s) => (s === 1 ? 0 : sign * W * (s - 1)));

const motion: IconMotionFile = {
  parts: {
    "left-top": { pivot: [9, 3.75] },
    "left-bottom": { pivot: [9, 18] },
    "left-edge": { pivot: [3.25, 13.125] },
    "right-top": { pivot: [15, 6] },
    "right-bottom": { pivot: [15, 20.25] },
    "right-edge": { pivot: [20.75, 10.875] },
  },
  steps: [
    [
      { part: "left-top", keyframes: { scaleX: stretch }, times, ease, duration: 0.85 },
      { part: "left-bottom", keyframes: { scaleX: stretch }, times, ease, duration: 0.85 },
      { part: "left-edge", keyframes: { x: slide(-1) }, times, ease, duration: 0.85 },
      { part: "right-top", keyframes: { scaleX: stretch }, times, ease, duration: 0.85 },
      { part: "right-bottom", keyframes: { scaleX: stretch }, times, ease, duration: 0.85 },
      { part: "right-edge", keyframes: { x: slide(1) }, times, ease, duration: 0.85 },
    ],
  ],
  // At 1.6 each outer edge slides out 1.38 and its stroke is still inside the
  // box.
  intensity: { min: 0.5, max: 1.6 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
