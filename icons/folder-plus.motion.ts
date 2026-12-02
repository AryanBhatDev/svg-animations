import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// folder-plus: a new folder is made. The plus is the actor; the folder
// outline is the stage and holds still. The plus pops up in scale where it
// sits, centred in the folder's body at [12, 13.4]: it grows, dips a little
// under its size and lands on it. A plain scale would thicken its strokes, so
// each arm is its own part and grows only along its own length (the bar in x,
// the stem in y); the strokes keep their weight.
//
// Told apart from file-plus (whose plus rises off the page as it grows): this
// plus stays put inside the folder and only swells, a bigger, rounder pop.
//
// Timing: an ease-out pop (a quick burst that slows), an in-out dip just
// under size and a settle onto the static frame, so a loop repeats with no
// seam. Both arms share one track shape, so the plus stays square.
const POP: CubicBezier = [0.2, 0.8, 0.35, 1];
const DIP: CubicBezier = [0.45, 0, 0.35, 1];
const SETTLE: CubicBezier = [0.3, 0.7, 0.3, 1];

const times = [0, 0.35, 0.7, 1];
const ease = [POP, DIP, SETTLE];
// A scale along an arm would stretch its round caps too (pointed at 1.45,
// blunt under a spring's dip), so each arm is a middle, its ends tucked a cap
// radius in, that grows about the centre, and two rigid end pieces (a cap
// radius long) that slide out and in with the tips (each arm is 5.5, half
// 2.75). The middle's stretched caps always end on the end pieces' inner
// ends, under them, and the tips stay true round caps.
const grow = [1, 1.3, 0.92, 1];
const tip = (sign: number) => grow.map((s) => sign * 2.75 * (s - 1));

const motion: IconMotionFile = {
  parts: {
    "plus-h": { pivot: [12, 13.4] },
    "plus-left": { pivot: [9.25, 13.4] },
    "plus-right": { pivot: [14.75, 13.4] },
    "plus-v": { pivot: [12, 13.4] },
    "plus-top": { pivot: [12, 10.65] },
    "plus-bottom": { pivot: [12, 16.15] },
  },
  steps: [
    [
      { part: "plus-h", keyframes: { scaleX: grow }, times, ease, duration: 0.6 },
      { part: "plus-left", keyframes: { x: tip(-1) }, times, ease, duration: 0.6 },
      { part: "plus-right", keyframes: { x: tip(1) }, times, ease, duration: 0.6 },
      { part: "plus-v", keyframes: { scaleY: grow }, times, ease, duration: 0.6 },
      { part: "plus-top", keyframes: { y: tip(-1) }, times, ease, duration: 0.6 },
      { part: "plus-bottom", keyframes: { y: tip(1) }, times, ease, duration: 0.6 },
    ],
  ],
  // At 1.5 the arms grow 45%: the stem's caps stay half a unit or more inside
  // the folder's top and bottom.
  intensity: { min: 0.5, max: 1.5 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
