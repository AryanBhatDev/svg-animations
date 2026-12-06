import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// send: the message is sent. The paper plane is the actor, the whole icon.
// It draws back a hair along its heading, flies off forwards and up the way
// its nose points (up and to the right, at 45°), floats at the end of the
// throw, and glides back home onto its rest spot. x and y share the keys, so
// it travels exactly along its heading. The crease runs from the rounded
// nose's apex (on the outline's centre line, not the curve's control point)
// to the fold, so neither of its round caps pokes past the outline.
//
// Timing: a small anticipation, an impulse launch (fast, slowing as it goes),
// a floating beat, and a long in-out glide onto the static frame, so a loop
// repeats with no seam.
const DRAW: CubicBezier = [0.4, 0, 0.6, 1];
const LAUNCH: CubicBezier = [0.16, 1, 0.3, 1];
const FLOAT: CubicBezier = [0.4, 0, 0.6, 1];
const GLIDE: CubicBezier = [0.45, 0, 0.3, 1];

const d = [0, -0.25, 1.1, 1.2, 0];

const motion: IconMotionFile = {
  parts: {
    plane: { pivot: [12, 12] },
  },
  steps: [
    [
      {
        part: "plane",
        keyframes: { x: d, y: d.map((v) => -v) },
        times: [0, 0.14, 0.42, 0.56, 1],
        ease: [DRAW, LAUNCH, FLOAT, GLIDE],
        duration: 0.8,
      },
    ],
  ],
  // At 1.5 the nose (stroke included) is over a unit inside the box's top
  // right corner.
  intensity: { min: 0.5, max: 1.5 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
