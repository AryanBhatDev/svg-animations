import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// italic: the letter leans. The slanted stem and the top bar are the actor;
// the bottom bar is the stage, the baseline the letter stands on. The stem
// leans further over (6° more, clockwise) about its foot on the baseline
// ([9.75, 20.25]), and the top bar rides along on the stem's top, so the
// bars stay level the way a slanted letter's serifs do; then it swings back
// up, a hair past its slant, and settles on it. A skew would thin the stem,
// so the lean is a turn of the stem and a translate of the bar: no stroke
// changes weight.
//
// Told apart from type (a press down) and bold (a swell): italic leans.
//
// The top bar's offsets are where the stem's top goes at each angle (worked
// out below), so it stays on the stem's end through the swing (between keys
// the stem's top follows an arc and the bar its chord: 0.02 apart at most).
//
// Timing: an in-out lean (pushed over), a swing back past the slant, a small
// return and an ease-out settle onto the static frame, so a loop leans again
// with no seam.
const LEAN: CubicBezier = [0.45, 0, 0.3, 1];
const SWING: CubicBezier = [0.45, 0, 0.55, 1];
const SETTLE: CubicBezier = [0.3, 0.7, 0.3, 1];

// The stem runs from its foot (9.75, 20.25) to its top (14.25, 3.75).
const DX = 14.25 - 9.75;
const DY = 20.25 - 3.75;
const L = Math.hypot(DX, DY);
const SLANT = Math.atan2(DX, DY);
const round = (v: number) => Math.round(v * 100) / 100 || 0;
const rotate = [0, 6, -1.2, 0.3, 0];
const rad = (deg: number) => (deg * Math.PI) / 180;
const x = rotate.map((r) => round(L * Math.sin(SLANT + rad(r)) - DX));
const y = rotate.map((r) => round(DY - L * Math.cos(SLANT + rad(r))));
const times = [0, 0.4, 0.7, 0.86, 1];
const ease = [LEAN, SWING, SWING, SETTLE];
const duration = 0.7;

const motion: IconMotionFile = {
  parts: {
    stem: { pivot: [9.75, 20.25] },
    top: { pivot: [14.25, 3.75] },
  },
  steps: [
    [
      { part: "stem", keyframes: { rotate }, times, ease, duration },
      { part: "top", keyframes: { x, y }, times, ease, duration },
    ],
  ],
  // At 1.5 the lean is 9° more: the top bar slides 2.6 right (its end's cap
  // stays inside the box's right edge) and the stem's top stays on it within
  // 0.1.
  intensity: { min: 0.5, max: 1.5 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
