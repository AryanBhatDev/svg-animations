import type { CubicBezier } from "@/lib/engine";
import { SWING_EASE } from "@/lib/engine/runtime-constants.generated";
import type { IconMotionFile } from "@/lib/icons/source";

// heading: a heading is text set taller. The H is the actor and it stretches
// up from its baseline, then springs back a hair under height and settles. A
// vertical scale would thin the bar and fatten nothing else, so the stretch
// is built from travel: each stem is a static lower piece (20 up to 9.5) and
// a moving upper piece (12 up to 4) that overlap by 2.5, collinear, so a stem
// lengthens with no break; the crossbar rides up half as far as the stem tops,
// because it sits halfway up the letter, as a true stretch from the baseline
// would carry it. Every stroke keeps its weight.
//
// Told apart from bold (a uniform swell) and type (the top bar presses down):
// the heading grows taller from its feet.
//
// Timing: the stretch is an impulse that brakes at full height; the dip under
// and the settle are springy swings, and the last leg eases onto the static
// frame, so a loop repeats with no seam.
const STRETCH: CubicBezier = [0.2, 0.85, 0.3, 1];
const times = [0, 0.38, 0.72, 1];
const ease = [STRETCH, SWING_EASE, SWING_EASE];
const top = [0, -1.5, 0.15, 0];
const bar = top.map((v) => v / 2);

const motion: IconMotionFile = {
  parts: {
    "top-left": { pivot: [6, 4] },
    "top-right": { pivot: [18, 4] },
    bar: { pivot: [12, 12] },
  },
  steps: [
    [
      { part: "top-left", keyframes: { y: top }, times, ease, duration: 0.6 },
      { part: "top-right", keyframes: { y: top }, times, ease, duration: 0.6 },
      { part: "bar", keyframes: { y: bar }, times, ease, duration: 0.6 },
    ],
  ],
  // At 1.6 the stem tops rise 2.4: their caps reach y 0.85, inside the box,
  // and the upper pieces still overlap the lower ones by a tenth.
  intensity: { min: 0.5, max: 1.6 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
