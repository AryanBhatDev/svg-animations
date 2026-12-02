import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// command: the key is pressed. The four loops are the actors, and there is
// no stage: the glyph is cut into four corners, each a loop with the two
// half-sides of the middle square it starts from. Every corner presses in
// along its own diagonal toward the centre, so the loops close in and the
// square between them shrinks; neighbouring half-sides move along the same
// line toward each other and overlap, so the square stays unbroken. Then the
// corners spring back a hair past rest and settle. Translates only, so no
// stroke changes weight.
//
// Told apart from target (rings close in on a bullseye, a pulse): this is a
// key press, a firm push in and a spring back, the whole glyph at once.
//
// Timing: keyboard's press: the push gathers and lands firmly (an in-out
// that arrives fast); the spring back is an impulse; the settle eases onto
// the static frame, so a loop repeats with no seam.
const PRESS: CubicBezier = [0.5, 0, 0.75, 1];
const SPRING: CubicBezier = [0.16, 1, 0.3, 1];
const SETTLE: CubicBezier = [0.3, 0.7, 0.3, 1];
const d = [0, 0.9, -0.1, 0];
const neg = d.map((v) => -v || 0);

const corner = (part: string, x: number[], y: number[]) => ({
  part,
  keyframes: { x, y },
  times: [0, 0.32, 0.7, 1],
  ease: [PRESS, SPRING, SETTLE],
  duration: 0.6,
});

const motion: IconMotionFile = {
  parts: {
    "corner-tl": { pivot: [9.25, 9.25] },
    "corner-tr": { pivot: [14.75, 9.25] },
    "corner-bl": { pivot: [9.25, 14.75] },
    "corner-br": { pivot: [14.75, 14.75] },
  },
  steps: [
    [
      corner("corner-tl", d, d),
      corner("corner-tr", neg, d),
      corner("corner-bl", d, neg),
      corner("corner-br", neg, neg),
    ],
  ],
  // At 1.75 each corner presses in 1.6, leaving the square 2.35 across; the
  // loops stay clear of each other.
  intensity: { min: 0.5, max: 1.75 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
