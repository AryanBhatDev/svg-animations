import type { CubicBezier } from "@/lib/engine";
import { SWING_EASE } from "@/lib/engine/runtime-constants.generated";
import type { IconMotionFile } from "@/lib/icons/source";

// scatter-chart: the data spreads. The axes are the stage and hold still; the
// five points are the actors. Each point pushes straight out along the line
// from the axes' corner [3.75, 20.25] by a tenth of its distance from it, so
// the whole cloud spreads out from the origin, far points travelling further
// than near ones (positions scale, the dots never do, so no stroke changes
// size); then the points draw back in a hair past their places and settle.
//
// Told apart from line-chart (redrawn), bar-chart and candlestick (vertical
// moves): only the scatter plot has free points, and they move apart.
//
// Timing: an ease-out push, an in-out return a hair past rest and a sine
// settle onto the static frame, 0.75 s, so a loop repeats with no seam.
const PUSH: CubicBezier = [0.2, 0.75, 0.35, 1];
const BACK: CubicBezier = [0.45, 0, 0.35, 1];

const corner = [3.75, 20.25];
const spread = [0, 0.1, -0.012, 0];
const points: [number, number][] = [
  [8.25, 15.75],
  [8.25, 8],
  [12.5, 12],
  [17.25, 14.25],
  [18.25, 6],
];
const round = (v: number) => Math.round(v * 1000) / 1000 || 0;

const motion: IconMotionFile = {
  parts: Object.fromEntries(points.map((p, i) => [`point-${i + 1}`, { pivot: p }])),
  steps: [
    points.map(([x, y], i) => ({
      part: `point-${i + 1}`,
      keyframes: {
        x: spread.map((k) => round(k * (x - corner[0]))),
        y: spread.map((k) => round(k * (y - corner[1]))),
      },
      times: [0, 0.4, 0.8, 1],
      ease: [PUSH, BACK, SWING_EASE],
      duration: 0.75,
    })),
  ],
  // At 1.5 the far top-right point (dot included) is over half a unit inside
  // the right edge and two inside the top.
  intensity: { min: 0.5, max: 1.5 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
