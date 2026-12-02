import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// kanban: a card moves on. The board is two columns, each a header line over
// its cards (rounded rects): two cards in the first column, one in the
// second. The first column's lower card is the actor; the headers and the
// other cards are the stage and hold still. The card hops one column right,
// into the empty slot under the second column's card (exactly one column,
// 9.5), so the board reads one, two; it holds a beat, then hops back.
//
// A hop is an arc: the card travels across with an in-out while it rises and
// falls on a half sine, so it lifts off its slot and lands in the next one.
// x and y share one track's ease, so the arc is computed here and sampled
// into even keys with linear legs (bug's technique); the in-out on the travel
// means each hop starts and lands at rest, so the last leg arrives into the
// static frame and a loop repeats with no seam.
//
// Intensity raises the hop only; the travel is fixed at one column.
const LINEAR: CubicBezier = [0, 0, 1, 1];
const COLUMN = 9.5;
const HEIGHT = 0.75;
const SAMPLES = 10;

// Smoothstep: an in-out with zero speed at both ends.
const inOut = (t: number) => t * t * (3 - 2 * t);
const round = (v: number) => Math.round(v * 1000) / 1000 || 0;

const HOP = 0.4; // share of the cycle each hop takes
const HOLD = 0.2; // share held in the next column

const x: number[] = [];
const y: number[] = [];
const times: number[] = [];
const hop = (from: number, to: number, start: number) => {
  for (let i = 0; i <= SAMPLES; i++) {
    if (i === 0 && times.length) continue;
    const s = inOut(i / SAMPLES);
    x.push(round(from + (to - from) * s));
    y.push(round(-HEIGHT * Math.sin(Math.PI * s)));
    times.push(round(start + (HOP * i) / SAMPLES));
  }
};
hop(0, COLUMN, 0);
hop(COLUMN, 0, HOP + HOLD);

const motion: IconMotionFile = {
  parts: {
    card: { pivot: [7.25, 17.875] },
  },
  steps: [
    [
      {
        part: "card",
        keyframes: { x, y },
        fixed: ["x"],
        times,
        ease: LINEAR,
        duration: 0.85,
      },
    ],
  ],
  // At 1.9 the hop lifts the card 1.4: its stroke passes a tenth of a unit
  // under the cards above it on either side.
  intensity: { min: 0.5, max: 1.9 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
