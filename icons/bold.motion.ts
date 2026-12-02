import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// bold: the B is set in bold. The whole letter (one path, one part) is the
// actor; there is no stage. It swells from the foot of its spine ([6.5,
// 20.2]), the corner where it stands on the baseline, so it grows up and to
// the right the way a heavier weight of the same letter takes more room,
// then dips a hair under size and settles. The intent asked for it to look
// heavier for a moment, but a thicker stroke breaks the family's one weight,
// so "bolder" is read as size, kept small: 6% (8% at the top of the dial),
// within the family's tolerance (message-circle's pop is 6%), so the stroke
// stays at weight to the eye.
//
// Told apart from type (the top presses down, the foot holds) and italic (a
// lean): bold grows.
//
// Timing: an impulse swell, an in-out dip under size and an ease-out settle
// onto the static frame, so a loop swells again with no seam.
const POP: CubicBezier = [0.16, 1, 0.3, 1];
const DIP: CubicBezier = [0.45, 0, 0.35, 1];
const SETTLE: CubicBezier = [0.3, 0.7, 0.3, 1];

const motion: IconMotionFile = {
  parts: {
    letter: { pivot: [6.5, 20.2] },
  },
  steps: [
    [
      {
        part: "letter",
        keyframes: { scale: [1, 1.06, 0.985, 1] },
        times: [0, 0.35, 0.72, 1],
        ease: [POP, DIP, SETTLE],
        duration: 0.6,
      },
    ],
  ],
  // At 1.33 the swell is 8%, the most the stroke can grow (to about 1.62)
  // and still read as the family's weight; the letter stays well in the box.
  intensity: { min: 0.5, max: 1.33 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
