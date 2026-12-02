import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// sparkles: the big one twinkles. The large four-pointed sparkle is the
// actor; the small plus and the dot are the stage and hold still. It turns a
// quarter turn about its centre ([10.5, 13.5]) and shrinks a little as it
// turns, then swells back to size as the turn lands, the glint of light
// catching it. Its four points are alike, so a quarter turn lands on the
// static frame exactly and a loop twinkles on with no seam.
//
// Told apart from star (a pop up in scale with a small twist and back): the
// sparkle dips smaller, never past its size, and turns a whole quarter.
//
// The shrink is mild (to 0.92) so the stroke keeps its weight to the eye
// (about 1.38 for an instant). Intensity doesn't scale a turning track, so
// there is no intensity dial.
//
// Timing: one driven in-out turn; the scale dips and returns on the same
// curve, so the two read as one twinkle.
const TWINKLE: CubicBezier = [0.6, 0, 0.3, 1];

const motion: IconMotionFile = {
  parts: {
    sparkle: { pivot: [10.5, 13.5], symmetry: 4 },
  },
  steps: [
    [
      {
        part: "sparkle",
        keyframes: { turn: [0, 1 / 4], scale: [1, 0.92, 1] },
        ease: TWINKLE,
        duration: 0.75,
      },
    ],
  ],
  seamless: true,
  dials: { intensity: false, loop: true },
};

export default motion;
