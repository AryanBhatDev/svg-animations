import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// square-check: the box is ticked. The check is the actor; the box is the
// stage. The check is check-circle's mark, one stroke, and the motion is the
// pen making it: from the short leg's top, down into the corner and up the
// long arm. It starts on the static frame: the mark runs back from its tip
// into the pen (rewound, never wiped), then is written out again in one
// stroke. As the pen lifts, the box reacts: box and tick click in together,
// a small dip and spring back, the way a checkbox gives under the click.
// The reaction comes after the mark is made and is smaller and shorter.
//
// Told apart from check-circle, shield-check and the other written checks
// by that click: a checkbox is a control that is pressed, not just a mark.
//
// Timing: as check-circle's write (retract 0.15 s, write 0.45 s), then the
// click: a quick press, a spring back and a settle onto the static frame
// (0.25 s), so a loop repeats with no seam.
const RETRACT: CubicBezier = [0.55, 0, 1, 0.45];
const WRITE: CubicBezier = [0.65, 0, 0.35, 1];
const PRESS: CubicBezier = [0.5, 0, 0.75, 1];
const SPRING: CubicBezier = [0.16, 1, 0.3, 1];
const SETTLE: CubicBezier = [0.3, 0.7, 0.3, 1];

const click = (part: string) => ({
  part,
  keyframes: { y: [0, 0.5, -0.06, 0] },
  times: [0, 0.3, 0.7, 1],
  ease: [PRESS, SPRING, SETTLE],
  duration: 0.25,
});

const motion: IconMotionFile = {
  parts: {
    box: { pivot: [12, 12] },
    check: { pivot: [12, 12] },
  },
  steps: [
    [{ part: "check", draw: true, retract: { duration: 0.15, ease: RETRACT }, duration: 0.45, ease: WRITE }],
    [click("box"), click("check")],
  ],
  // Intensity scales only the click: at 2 the box dips a unit and its bottom
  // edge stays inside the box.
  intensity: { min: 0.5, max: 2 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
