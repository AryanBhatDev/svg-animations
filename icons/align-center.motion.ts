import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// align-center: the text is centred. The three lines are the actors; the
// centre axis they share is the stage (where they meet, not a drawn line).
// Each line is drawn as two halves that meet at the centre and overlap there,
// so a line can shorten without scaling: both ends of a row draw in toward
// the centre by the same amount, the rows by different amounts, then spread
// back out together and land on the static frame. Each row stays balanced
// about the axis on every frame, which is what centring means. The halves
// only travel, and their overlap is collinear, so every stroke keeps its
// weight and no row ever shows a break.
//
// Told apart from align-left (the lines go ragged and slide back flush to
// one edge, all moving the same way): here both ends of a line move toward
// each other, symmetric about the centre.
//
// Timing: the draw-in is an in-out; a short hold lets the narrow column read;
// the spread back brakes into place (an ease-out), so a loop repeats with no
// seam.
const IN: CubicBezier = [0.45, 0, 0.35, 1];
const HOLD: CubicBezier = [0, 0, 1, 1];
const OUT: CubicBezier = [0.3, 0.75, 0.35, 1];
const half = (part: string, d: number) => ({
  part,
  keyframes: { x: [0, d, d, 0] },
  times: [0, 0.38, 0.5, 1],
  ease: [IN, HOLD, OUT],
  duration: 0.75,
});

const motion: IconMotionFile = {
  parts: {
    "row-1-left": { pivot: [3.75, 6.5] },
    "row-1-right": { pivot: [20.25, 6.5] },
    "row-2-left": { pivot: [6.75, 12] },
    "row-2-right": { pivot: [17.25, 12] },
    "row-3-left": { pivot: [5, 17.5] },
    "row-3-right": { pivot: [19, 17.5] },
  },
  steps: [
    [
      half("row-1-left", 2),
      half("row-1-right", -2),
      half("row-2-left", 1),
      half("row-2-right", -1),
      half("row-3-left", 1.5),
      half("row-3-right", -1.5),
    ],
  ],
  // Each half runs 1 past the centre at rest, so the halves never share an
  // edge (two caps meeting end to end leave an antialiased seam). At 2 the
  // middle row is 6.5 long and each half's inner end is still hidden in the
  // other; the lines only get shorter, so the box holds.
  intensity: { min: 0.5, max: 2 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
