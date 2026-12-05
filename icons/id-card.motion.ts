import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// id-card: its details are filled in. The card (the rounded outline) is the
// stage and holds still; the details on it are the actor, one stroke of
// subpaths authored in the order a hand fills a card in: the photo's head
// (a circle from its top, anticlockwise), the shoulders (from the left foot
// over to the right), then the name line and the shorter line under it, each
// left to right. The owner asked for the person and the lines to come in
// order, so the details are drawn one after another, each as one continuous
// line. It starts on the static frame: the details first run back into the
// pen from the last line's end (rewound, never wiped), then are drawn out
// again, ending on the finished card.
//
// Timing: the rewind is short and gathers speed (an ease-in, 0.15 s); the
// drawing gathers speed off the head and slows into the last line (an
// in-out, 0.7 s). Each cycle starts and ends full, so a loop repeats with no
// seam.
const RETRACT: CubicBezier = [0.55, 0, 1, 0.45];
const DRAW: CubicBezier = [0.45, 0, 0.4, 1];

const motion: IconMotionFile = {
  parts: {
    details: { pivot: [12, 12] },
  },
  steps: [[{ part: "details", draw: true, retract: { duration: 0.15, ease: RETRACT }, duration: 0.7, ease: DRAW }]],
  seamless: true,
  // A draw has no amplitude to scale.
  dials: { intensity: false, loop: true },
};

export default motion;
