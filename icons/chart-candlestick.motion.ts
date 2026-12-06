import type { CubicBezier } from "@/lib/engine";
import { SWING_EASE } from "@/lib/engine/runtime-constants.generated";
import type { IconMotionFile } from "@/lib/icons/source";

// chart-candlestick: a live price. The three candles (body and wicks) are
// the actors; the axes are the stage and hold still. The price ticks: the
// outer candles rise while the middle one falls, then they swap, smaller,
// and all three settle back onto their places, the market quieting. Each
// candle moves whole, up and down only, so no stroke changes weight (a
// stretched body would thicken its top and bottom edges).
//
// Told apart from bar-chart (bars sink and grow from the baseline, one after
// another) and line-chart (the line redrawn): candles float, so they bob, in
// alternation, together.
//
// Timing: an ease-out first tick, an in-out swap, then sine legs onto the
// static frame, 0.75 s, so a loop repeats with no seam.
const TICK: CubicBezier = [0.2, 0.8, 0.35, 1];
const SWAP: CubicBezier = [0.45, 0, 0.35, 1];

const times = [0, 0.28, 0.6, 0.82, 1];
const ease = [TICK, SWAP, SWING_EASE, SWING_EASE];
const up = [0, -1.25, 1, -0.4, 0];
const down = up.map((v) => -v || 0);

const motion: IconMotionFile = {
  parts: {
    "candle-1": { pivot: [9, 11.75] },
    "candle-2": { pivot: [13.5, 9] },
    "candle-3": { pivot: [18, 12.75] },
  },
  steps: [
    [
      { part: "candle-1", keyframes: { y: up }, times, ease, duration: 0.75 },
      { part: "candle-2", keyframes: { y: down }, times, ease, duration: 0.75 },
      { part: "candle-3", keyframes: { y: up }, times, ease, duration: 0.75 },
    ],
  ],
  // At 1.5 the right candle's lower wick, dipping 1.5, still clears the
  // x-axis stroke; the middle one's top wick stays inside the box.
  intensity: { min: 0.5, max: 1.5 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
