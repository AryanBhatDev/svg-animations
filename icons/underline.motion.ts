import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// underline: the text is underlined. The line under the letter is the actor;
// the U is the stage and holds still. Underlining is a stroke being made, so
// the line is drawn: it is first taken back from its right end, as a pen
// lifts off, then struck again under the letter from left to right in one
// continuous stroke, the way a hand underlines a word. It is one single-path
// stroke, so it never breaks into pieces, and a draw keeps its weight.
//
// Told apart from type (the bar pressed down its stem), bold (a swell) and
// italic (a lean): only the line moves, and it is written, not moved.
//
// Timing: the take-back is a quick ease-in; the stroke is an in-out, quick
// through the middle and slowing as it reaches the right end, landing on the
// full line, so a loop repeats with no seam.
const RETRACT: CubicBezier = [0.55, 0, 1, 0.45];
const STRIKE: CubicBezier = [0.65, 0, 0.35, 1];

const motion: IconMotionFile = {
  parts: {
    line: { pivot: [4.75, 20.25] },
  },
  steps: [[{ part: "line", draw: true, retract: { duration: 0.15, ease: RETRACT }, duration: 0.5, ease: STRIKE }]],
  seamless: true,
  // A draw has no amplitude to scale.
  dials: { intensity: false, loop: true },
};

export default motion;
