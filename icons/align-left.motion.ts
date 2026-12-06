import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// align-left: the text is aligned left. The three lines are the actors; the
// left margin they share is the stage (it is where they land, not a drawn
// line). The lines drift right by different amounts, so their left ends go
// ragged, then slide back together and come to rest flush against the margin
// at the same moment. They stop at the edge with no overshoot: a line that
// went past it would no longer be aligned. They only travel, so the strokes
// keep their weight.
//
// Told apart from file-text (lines set one after another with an overshoot)
// and list-ordered (rows stepping forward in turn): the lines move together
// and the beat is the moment they line up.
//
// Timing: the drift is an in-out; a short hold lets the ragged edge read; the
// slide back is quick and brakes into the margin (an ease-out), landing on
// the static frame, so a loop repeats with no seam.
const DRIFT: CubicBezier = [0.45, 0, 0.35, 1];
const HOLD: CubicBezier = [0, 0, 1, 1];
const ALIGN: CubicBezier = [0.3, 0.75, 0.35, 1];
const row = (part: string, d: number) => ({
  part,
  keyframes: { x: [0, d, d, 0] },
  times: [0, 0.38, 0.5, 1],
  ease: [DRIFT, HOLD, ALIGN],
  duration: 0.75,
});

const motion: IconMotionFile = {
  parts: {
    "row-1": { pivot: [3.75, 6.5] },
    "row-2": { pivot: [3.75, 12] },
    "row-3": { pivot: [3.75, 17.5] },
  },
  steps: [[row("row-1", 1), row("row-2", 2), row("row-3", 1.5)]],
  // At 1.5 the long top line drifts 1.5: its right cap reaches 22.5, 1.5
  // inside the box.
  intensity: { min: 0.5, max: 1.5 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
