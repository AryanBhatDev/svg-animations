import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// activity: the trace is recorded. The pulse is one stroke, authored left to
// right the way a monitor writes it: the flat lead-in, up the spike, down into
// the trough, back up to the line and out along the flat tail. It starts on
// the static frame: the trace first runs back from its tail into the pen (the
// stroke rewound, never wiped), then is written out again in one continuous
// stroke from start to finish, ending on the full line.
//
// Timing: the retract is short and gathers speed (an ease-in, 0.15 s); the
// trace runs at a nearly steady pace like a monitor's sweep, easing only at
// its ends (0.75 s, longer than check's because the path is about twice as
// long). Each cycle starts and ends full, so a loop repeats with no seam.
const RETRACT: CubicBezier = [0.55, 0, 1, 0.45];
const TRACE: CubicBezier = [0.4, 0, 0.4, 1];

const motion: IconMotionFile = {
  parts: {
    pulse: { pivot: [12, 12] },
  },
  steps: [[{ part: "pulse", draw: true, retract: { duration: 0.15, ease: RETRACT }, duration: 0.75, ease: TRACE }]],
  seamless: true,
  // A draw has no amplitude to scale.
  dials: { intensity: false, loop: true },
};

export default motion;
