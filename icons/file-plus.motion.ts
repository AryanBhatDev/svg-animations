import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// file-plus: a new page is made. The plus is the actor; the page (outline and
// dog-ear) is the stage and holds still. The plus pops up off the page: it
// grows about its centre, [12, 14], as it lifts a unit towards the top of the
// page, then drops back a hair past its place, a touch under size, and
// settles. A plain scale would thicken its strokes, so each arm is its own
// part and grows only along its own length (the bar in x, the stem in y); the
// strokes keep their weight.
//
// Told apart from folder-plus and user-plus (whose pluses pop in place): this
// one rises as it grows, the new page's plus popping up out of the sheet.
//
// Timing: an ease-out pop (a quick burst that slows at the top), an in-out
// drop just under size and past its place, and a settle onto the static
// frame, so a loop repeats with no seam. Both arms share the keys, so the
// plus stays square and whole.
const POP: CubicBezier = [0.2, 0.8, 0.35, 1];
const DROP: CubicBezier = [0.45, 0, 0.35, 1];
const SETTLE: CubicBezier = [0.3, 0.7, 0.3, 1];

const times = [0, 0.35, 0.7, 1];
const ease = [POP, DROP, SETTLE];
const y = [0, -1, 0.1, 0];
// A scale along an arm would stretch its round caps too (pointed at 1.5,
// blunt under a spring's dip), so each arm is a middle, its ends tucked a cap
// radius in, that grows about the centre, and two rigid end pieces (a cap
// radius long) that slide out and in with the tips (each arm is 5, half 2.5),
// all lifting together. The middle's stretched caps always end on the end
// pieces' inner ends, under them, and the tips stay true round caps.
const grow = [1, 1.25, 0.94, 1];
const tip = (sign: number) => grow.map((s) => sign * 2.5 * (s - 1));

const motion: IconMotionFile = {
  parts: {
    "plus-h": { pivot: [12, 14] },
    "plus-left": { pivot: [9.5, 14] },
    "plus-right": { pivot: [14.5, 14] },
    "plus-v": { pivot: [12, 14] },
    "plus-top": { pivot: [12, 11.5] },
    "plus-bottom": { pivot: [12, 16.5] },
  },
  steps: [
    [
      { part: "plus-h", keyframes: { y, scaleX: grow }, times, ease, duration: 0.6 },
      { part: "plus-left", keyframes: { y, x: tip(-1) }, times, ease, duration: 0.6 },
      { part: "plus-right", keyframes: { y, x: tip(1) }, times, ease, duration: 0.6 },
      { part: "plus-v", keyframes: { y, scaleY: grow }, times, ease, duration: 0.6 },
      { part: "plus-top", keyframes: { y: tip(-1).map((d, i) => d + y[i]) }, times, ease, duration: 0.6 },
      { part: "plus-bottom", keyframes: { y: tip(1).map((d, i) => d + y[i]) }, times, ease, duration: 0.6 },
    ],
  ],
  // At 2 the plus lifts 2 and its arms grow half again: the stem's top stays
  // 3 units inside the page, the bar's ends 1.5 from its sides.
  intensity: { min: 0.5, max: 2 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
