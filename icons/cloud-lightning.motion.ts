import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// cloud-lightning: lightning strikes. The bolt is the actor; the cloud
// (cloud's outline, moved up 3) is the stage and holds still. The bolt is one
// zigzag stroke that starts on the cloud's base and runs down to its tip, and
// a strike is that stroke being made, so this is a draw: the bolt draws back
// up into the cloud from its tip (rewound, never wiped; its start hides in
// the base's stroke), then strikes down out of the cloud again in one stroke,
// ending on the full bolt.
//
// Timing: the draw-back gathers (an in-out, 0.25 s); the strike is quick off
// the mark and slams to a stop at the tip (a steep ease-out, 0.3 s). Each
// cycle starts and ends on the full bolt, so a loop strikes again with no
// seam. Told from zap (the whole bolt jolts down): here the stroke itself
// is struck out of the cloud.
const GATHER: CubicBezier = [0.45, 0, 0.55, 1];
const STRIKE: CubicBezier = [0.16, 1, 0.3, 1];

const motion: IconMotionFile = {
  parts: {
    bolt: { pivot: [13, 15.25] },
  },
  steps: [[{ part: "bolt", draw: true, retract: { duration: 0.25, ease: GATHER }, duration: 0.3, ease: STRIKE }]],
  seamless: true,
  // A draw has no amplitude to scale.
  dials: { intensity: false, loop: true },
};

export default motion;
