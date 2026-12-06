import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// terminal: the cursor waits for input. The underscore cursor after the
// prompt is the actor; the window and the prompt chevron are the stage and
// hold still. A terminal cursor blinks: it is on, switches off, stays off a
// beat, switches back on. A blink is a switch, not a fade or a wipe, so each
// change is instant: the cursor collapses to nothing along its own length
// (scaleX 0, which also takes its round caps) and comes back whole at a
// duplicated time, and the track holds still between the switches. The
// runtime has no opacity, and a scale along a stroke's own length keeps its
// weight; at 0 nothing is drawn at all.
//
// Timing: on for a short beat, off for 0.36 s, on for the rest of the cycle,
// close to a real cursor's half-second rhythm; the Engine's rest beat between
// cycles is more "on", so a loop blinks steadily with no seam. Holds are
// linear (the value doesn't change). A blink has no amplitude to scale, so
// intensity is fixed.
const HOLD: CubicBezier = [0, 0, 1, 1];

const motion: IconMotionFile = {
  parts: {
    cursor: { pivot: [14.5, 14.75] },
  },
  steps: [
    [
      {
        part: "cursor",
        keyframes: { scaleX: [1, 1, 0, 0, 1, 1] },
        times: [0, 0.1, 0.1, 0.55, 0.55, 1],
        ease: [HOLD, HOLD, HOLD, HOLD, HOLD],
        duration: 0.8,
      },
    ],
  ],
  seamless: true,
  dials: { intensity: false, loop: true },
};

export default motion;
