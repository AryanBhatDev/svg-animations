import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// line-chart: the line is plotted. The data line is the actor; the axes are
// the stage and hold still. The line is one stroke, so the motion is the pen
// plotting it: from its first point on the left, across the axes to its last
// point on the right, the order the path is authored in. It starts on the
// static frame: the line first runs back from its tip into the pen (rewound,
// never wiped), then is drawn across again in one stroke, ending on the
// finished line.
//
// Timing: the retract is short and gathers speed (an ease-in, 0.15 s); the
// plot is an in-out (0.6 s), a little longer than check's because the line is
// longer. Each cycle starts and ends full, so a loop repeats with no seam.
const RETRACT: CubicBezier = [0.55, 0, 1, 0.45];
const PLOT: CubicBezier = [0.65, 0, 0.35, 1];

const motion: IconMotionFile = {
  parts: {
    line: { pivot: [12, 12] },
  },
  steps: [[{ part: "line", draw: true, retract: { duration: 0.15, ease: RETRACT }, duration: 0.6, ease: PLOT }]],
  seamless: true,
  // A draw has no amplitude to scale.
  dials: { intensity: false, loop: true },
};

export default motion;
