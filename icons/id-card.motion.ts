import type { CubicBezier } from "@/lib/engine";
import { SWING_EASE } from "@/lib/engine/runtime-constants.generated";
import type { IconMotionFile } from "@/lib/icons/source";

// id-card: it is shown. The card (outline, photo and text lines, one part)
// is the actor; whoever checks it is implied. It is flashed: lifted 1.25 with
// a small 5° tilt, the way a card is held up to be seen, then lowered back,
// a hair past level, and settles. A flip to show its edge would squash the
// card along x and thin its strokes, so the card is raised instead.
// Translate and turn only, so no stroke changes weight.
//
// Told apart from credit-card (swiped level along its length) and ticket (the
// stub tears): the card rises and tilts towards whoever looks at it.
//
// Timing: an ease-out lift, a short hold, an in-out lower a hair past rest
// and a sine settle onto the static frame, 0.8 s, so a loop repeats with no
// seam.
const LIFT: CubicBezier = [0.2, 0.75, 0.35, 1];
const LOWER: CubicBezier = [0.45, 0, 0.35, 1];

const times = [0, 0.32, 0.46, 0.84, 1];
const ease = [LIFT, LOWER, LOWER, SWING_EASE];

const motion: IconMotionFile = {
  parts: {
    card: { pivot: [12, 12] },
  },
  steps: [
    [
      {
        part: "card",
        keyframes: { y: [0, -1.25, -1.15, 0.12, 0], rotate: [0, -5, -4.6, 0.4, 0] },
        times,
        ease,
        duration: 0.8,
      },
    ],
  ],
  // At 1.5 the card rises 1.9 and tilts 7.5°: its top-right corner (stroke
  // included) stays two units inside the top edge.
  intensity: { min: 0.5, max: 1.5 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
