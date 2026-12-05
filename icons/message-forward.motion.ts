import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// message-forward: the message is passed on. The arrow is the route the
// message takes, one part, written in travel order: up from the foot of the
// curve, where the message came in, round the bend and out to the right,
// then the head where it is going. The whole route is drawn on from its
// origin to its end, arrowhead last, the way the message goes forward.
//
// Told apart from reply (its head reaches back out to the left while the
// curve holds), from send (the paper plane flies off) and from redo (the
// whole hooked arrow steps forward): here nothing moves, the path itself
// runs forward.
//
// Timing: a short retract rewinds the arrow from its head (so the play starts
// on the static frame), then an in-out draw writes it again and ends on the
// full arrow, so a loop repeats with no seam.
const RETRACT: CubicBezier = [0.55, 0, 1, 0.45];
const DRAW: CubicBezier = [0.5, 0, 0.35, 1];

const motion: IconMotionFile = {
  parts: {
    arrow: { pivot: [12, 12] },
  },
  steps: [[{ part: "arrow", draw: true, retract: { duration: 0.15, ease: RETRACT }, duration: 0.6, ease: DRAW }]],
  seamless: true,
  // A draw has no amplitude to scale.
  dials: { intensity: false, loop: true },
};

export default motion;
