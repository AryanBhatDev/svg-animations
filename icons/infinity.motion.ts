import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// infinity: the endless loop is drawn. The figure of eight on its side is one
// continuous stroke, authored from its crossing [12, 12]: up round the right
// loop, back through the crossing, round the left loop and home to the
// crossing, the way a hand writes ∞ without lifting the pen. It starts on the
// static frame: the loop first runs back from its end into the pen (the
// stroke rewound, never wiped), then is written out again in one stroke from
// start to finish, ending on the closed figure.
//
// Timing: the retract is short and gathers speed (an ease-in, 0.15 s); the
// writing runs at a nearly steady pace, easing only at its ends, as a pen
// going round and round (0.75 s, activity's pace for a path of about the
// same length). Each cycle starts and ends full, so a loop repeats with no
// seam.
const RETRACT: CubicBezier = [0.55, 0, 1, 0.45];
const WRITE: CubicBezier = [0.4, 0, 0.4, 1];

const motion: IconMotionFile = {
  parts: {
    infinity: { pivot: [12, 12] },
  },
  steps: [[{ part: "infinity", draw: true, retract: { duration: 0.15, ease: RETRACT }, duration: 0.75, ease: WRITE }]],
  seamless: true,
  // A draw has no amplitude to scale.
  dials: { intensity: false, loop: true },
};

export default motion;
