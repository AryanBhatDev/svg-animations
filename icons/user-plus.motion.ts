import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// user-plus: someone is added. The plus beside the person is the actor; the
// person (users' front figure) is the stage and holds still. The plus pops up
// in scale and settles: it grows about its centre, [18.75, 11], dips a little
// under its size and lands on it. A plain scale would thicken its strokes, so
// each arm is its own part and grows only along its own length (the bar in x,
// the stem in y); the strokes keep their weight.
//
// Timing: an ease-out pop (a quick burst that slows), an in-out dip just
// under size and a settle onto the static frame, so a loop repeats with no
// seam. Both arms share one track shape, so the plus stays square.
const POP: CubicBezier = [0.2, 0.8, 0.35, 1];
const DIP: CubicBezier = [0.45, 0, 0.35, 1];
const SETTLE: CubicBezier = [0.3, 0.7, 0.3, 1];

const times = [0, 0.35, 0.7, 1];
const ease = [POP, DIP, SETTLE];

const motion: IconMotionFile = {
  parts: {
    "plus-h": { pivot: [18.75, 11] },
    "plus-v": { pivot: [18.75, 11] },
  },
  steps: [
    [
      { part: "plus-h", keyframes: { scaleX: [1, 1.3, 0.92, 1] }, times, ease, duration: 0.6 },
      { part: "plus-v", keyframes: { scaleY: [1, 1.3, 0.92, 1] }, times, ease, duration: 0.6 },
    ],
  ],
  // At 1.5 the arms grow 45%: the bar's right cap is half a unit inside the
  // box, its left cap well clear of the head.
  intensity: { min: 0.5, max: 1.5 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
