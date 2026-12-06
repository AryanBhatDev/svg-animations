import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// receipt: it is printed out of the slot. The printer's slot (the top bar and
// its two short jaws) is the stage and holds still; the slip is the actor, in
// parts: its two sides (`slip`), its torn zigzag edge (`edge`) and its three
// printed lines. The slip winds back up into the slot until only the torn
// edge hangs out under it, then is fed out again at the printer's steady pace
// to its full length.
//
// No clipping in stroke art, so the slot hides what is inside the printer by
// the slip's geometry: the sides shorten towards the slot (scaleY about the
// slot line; a vertical line keeps its width), the edge rides on their foot,
// and each printed line rides with the paper until it reaches the slot, where
// it stops and lies under the slot bar's own stroke (same width, same
// colour, so it is hidden). Fed out, each line leaves the slot just as the
// paper under it does, so the lines come out in the order they were printed.
// At the deepest point the edge's teeth touch the slot bar.
//
// Joins: the sides' feet and the edge's ends are the same points on every
// frame (every part shares one set of times and eases, and within each leg
// every part's value is affine in the paper's travel), so no cap ever pokes
// out of a corner; the sides' tops stay under the slot bar.
//
// Timing: a quick in-out wind back (0.18 s), a short hold, then the feed: a
// smooth start, the steady run and an ease onto the static frame. The legs
// are one retract curve and one feed curve, split where a line meets the
// slot (/tmp/qrev/receipt-gen.mjs), so the paper never changes speed at a
// split.
const HOLD: CubicBezier = [0, 0, 1, 1];
const times = [0, 0.0803, 0.1041, 0.1298, 0.2, 0.3, 0.4854, 0.5695, 0.6608, 1];
const ease: CubicBezier[] = [
  [0.4626, 0, 0.7534, 0.4431],
  [0.349, 0.3171, 0.6717, 0.6615],
  [0.3167, 0.3519, 0.639, 0.6976],
  [0.2529, 0.5796, 0.5577, 1],
  HOLD,
  [0.4106, 0, 0.7118, 0.4204],
  [0.3312, 0.3024, 0.6545, 0.6481],
  [0.3062, 0.3385, 0.6313, 0.6829],
  [0.2366, 0.5569, 0.54, 1],
];
const timing = { times, ease, duration: 0.9 };

const motion: IconMotionFile = {
  parts: {
    slip: { pivot: [12, 3.75] },
    edge: { pivot: [12, 20.25] },
    "line-1": { pivot: [12, 8.5] },
    "line-2": { pivot: [12, 12] },
    "line-3": { pivot: [10.75, 15.5] },
  },
  steps: [
    [
      { part: "slip", keyframes: { scaleY: [1, 0.7121, 0.5, 0.2879, 0.0758, 0.0758, 0.2879, 0.5, 0.7121, 1] }, ...timing },
      { part: "edge", keyframes: { y: [0, -4.75, -8.25, -11.75, -15.25, -15.25, -11.75, -8.25, -4.75, 0] }, ...timing },
      { part: "line-1", keyframes: { y: [0, -4.75, -4.75, -4.75, -4.75, -4.75, -4.75, -4.75, -4.75, 0] }, ...timing },
      { part: "line-2", keyframes: { y: [0, -4.75, -8.25, -8.25, -8.25, -8.25, -8.25, -8.25, -4.75, 0] }, ...timing },
      { part: "line-3", keyframes: { y: [0, -4.75, -8.25, -11.75, -11.75, -11.75, -11.75, -8.25, -4.75, 0] }, ...timing },
    ],
  ],
  seamless: true,
  // The slip winds all the way into the slot and no further: there is no
  // amplitude to scale.
  dials: { intensity: false, loop: true },
};

export default motion;
