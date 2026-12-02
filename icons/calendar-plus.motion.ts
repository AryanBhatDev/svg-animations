import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// calendar-plus: an event is added to the day. The plus is the actor; the
// calendar (frame, binding and rings) is the stage and holds still. The plus
// is pressed into place on the page like a pin twisted home: it spins a
// quarter turn about its centre ([12, 15.25]), shooting a little past and
// springing back, and lands. A plus looks the same after a quarter turn
// (symmetry 4), so it lands on the static frame. Turn only, so its strokes
// keep their weight (a scale pop would thicken them). The plus is one
// subpath (its arms retraced from the centre), so a turned plus measures
// exactly like the rest one, arm tip for arm tip.
//
// Told apart from file-plus (the plus rises as it grows), folder-plus and
// user-plus (the plus grows in place) and calendar-check (a check written,
// then the calendar sways): only this plus twists.
//
// Timing: one quick twist with an overshooting ease-out (past the quarter
// and back), decelerating into rest, 0.6 s. A turn is never scaled, so
// intensity is fixed.
const TWIST: CubicBezier = [0.3, 1.45, 0.45, 1];

const motion: IconMotionFile = {
  parts: {
    plus: { pivot: [12, 15.25], symmetry: 4 },
  },
  steps: [[{ part: "plus", keyframes: { turn: [0, 1 / 4] }, duration: 0.6, ease: TWIST }]],
  seamless: true,
  dials: { intensity: false, loop: true },
};

export default motion;
