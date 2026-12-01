import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// banknote: it is counted. The whole note (outline, centre medallion and the
// two corner dots, one part) is the actor; there is no stage. A note flicked
// past the thumb while counting tips one way, then the other, smaller each
// time, and comes to rest flat. It rocks about the middle of its bottom edge,
// [12, 17.75], where the counting hand holds it. A true bend would need the
// note's sides to shorten, which thins their strokes, so the flex is drawn as
// this in-plane rock. A rotation only, so no stroke changes weight.
//
// Timing: as battery's wiggle: evenly spaced keys (a swing keeps its period),
// a sine ease-out on the flicked first leg and swings after, the last leg
// easing onto the static frame, so a loop repeats with no seam.
const FLICK: CubicBezier = [0.33, 1, 0.68, 1];
const SWING: CubicBezier = [0.37, 0, 0.63, 1];

const motion: IconMotionFile = {
  parts: {
    note: { pivot: [12, 17.75] },
  },
  steps: [
    [
      {
        part: "note",
        keyframes: { rotate: [0, -5, 4, -2.5, 1, 0] },
        times: [0, 0.2, 0.4, 0.6, 0.8, 1],
        ease: [FLICK, SWING, SWING, SWING, SWING],
        duration: 0.7,
      },
    ],
  ],
  // At 1.5 the note tips 7.5°, its top corners (stroke included) about half a
  // unit inside the box.
  intensity: { min: 0.5, max: 1.5 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
