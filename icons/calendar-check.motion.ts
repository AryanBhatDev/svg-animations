import type { CubicBezier } from "@/lib/engine";
import { SWING_EASE } from "@/lib/engine/runtime-constants.generated";
import type { IconMotionFile } from "@/lib/icons/source";

// calendar-check: the day is ticked off. The check is the actor; the calendar
// (frame, binding and rings) is the stage. The check is check-circle's mark,
// one stroke, written as a pen writes it: from the short leg's top, down
// into the corner and up the long arm. It starts on the static frame: the mark
// runs back from its tip into the pen (rewound, never wiped), then is written
// out again in one stroke. As the pen lifts off, the calendar reacts: it
// hangs from its rings, so the stroke sets it swaying a little about the
// rings' tops ([12, 3.5]), the page and its tick together, dying away.
// The reaction comes after the mark is made and is smaller and shorter.
//
// Told apart from check-circle, shield-check and file-check (the mark only)
// and square-check (a box clicked down) by that sway: a wall calendar swings
// on its nail when you tick a day.
//
// Timing: as check-circle's write (retract 0.15 s, write 0.45 s), then the
// sway: three evenly spaced legs, a pendulum's sine in-out, onto the static
// frame (0.3 s), so a loop repeats with no seam.
const RETRACT: CubicBezier = [0.55, 0, 1, 0.45];
const WRITE: CubicBezier = [0.65, 0, 0.35, 1];
const PUSHED: CubicBezier = [0.33, 1, 0.68, 1];

const sway = (part: string) => ({
  part,
  keyframes: { rotate: [0, 3, -1.5, 0] },
  times: [0, 1 / 3, 2 / 3, 1],
  ease: [PUSHED, SWING_EASE, SWING_EASE],
  duration: 0.3,
});

const motion: IconMotionFile = {
  parts: {
    calendar: { pivot: [12, 3.5] },
    check: { pivot: [12, 3.5] },
  },
  steps: [
    [{ part: "check", draw: true, retract: { duration: 0.15, ease: RETRACT }, duration: 0.45, ease: WRITE }],
    [sway("calendar"), sway("check")],
  ],
  // Intensity scales only the sway: past 1.5 the frame's bottom corners
  // would swing out of the box.
  intensity: { min: 0.5, max: 1.5 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
