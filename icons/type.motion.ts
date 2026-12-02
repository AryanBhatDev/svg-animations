import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// type: the T is pressed. The top bar (with its serifs) and the upper half
// of the stem are the actor; the lower stem and the foot are the stage, the
// letter standing on its baseline. Pressed from above, the bar moves down
// along the stem, the upper stem sliding over the lower (the two halves
// overlap by 1.75 and run on one line, so the stem looks like one stroke
// getting shorter), and springs back up a little past rest and settles. The
// letter squashes without any stroke changing weight: a translate only.
//
// Told apart from keyboard (dots tapped in a typing run) and bold (a swell
// from the baseline): only the top comes down, the foot holds.
//
// Timing: an impulse press, an in-out spring that passes rest, a small
// rebound and an ease-out settle onto the static frame, so a loop presses
// again with no seam.
const PRESS: CubicBezier = [0.2, 0.7, 0.4, 1];
const SPRING: CubicBezier = [0.45, 0, 0.35, 1];
const SETTLE: CubicBezier = [0.3, 0.7, 0.3, 1];

const motion: IconMotionFile = {
  parts: {
    bar: { pivot: [12, 3.75] },
  },
  steps: [
    [
      {
        part: "bar",
        keyframes: { y: [0, 1.25, -0.3, 0.1, 0] },
        times: [0, 0.3, 0.62, 0.84, 1],
        ease: [PRESS, SPRING, SPRING, SETTLE],
        duration: 0.6,
      },
    ],
  ],
  // At 1.6 the bar comes down 2: the upper stem's end (12.75 at rest) reaches
  // 14.75, still on the lower stem, so the stem never breaks; nothing stands
  // between the bar and the foot.
  intensity: { min: 0.5, max: 1.6 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
