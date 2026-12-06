import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// crop: the frame tightens. The two corner brackets are the actors; there is
// no stage. Each is dragged in along the diagonal toward the other, the lower
// left up and right, the upper right down and left, so the crop frame they
// make closes in on the picture, holds for an instant, and is let back out to
// where it was. Translates only, so no stroke changes weight.
//
// Told apart from minimize (four corners snapping in with an impulse and an
// overshoot): two crossed brackets, dragged in with a deliberate in-out, a
// hold, and an eased return with no overshoot, the way a crop handle moves
// under a hand.
//
// Timing: the drag in is an in-out; a short hold; the return an in-out that
// eases onto the static frame, so a loop crops again with no seam.
const DRAG: CubicBezier = [0.45, 0, 0.3, 1];
const HOLD: CubicBezier = [0, 0, 1, 1];
const RETURN: CubicBezier = [0.45, 0, 0.35, 1];

const times = [0, 0.4, 0.55, 1];
const ease = [DRAG, HOLD, RETURN];
const inward = [0, 1, 1, 0];
const outward = inward.map((v) => -v);

const motion: IconMotionFile = {
  parts: {
    lower: { pivot: [6.25, 17.75] },
    upper: { pivot: [17.75, 6.25] },
  },
  steps: [
    [
      { part: "lower", keyframes: { x: inward, y: outward }, times, ease, duration: 0.75 },
      { part: "upper", keyframes: { x: outward, y: inward }, times, ease, duration: 0.75 },
    ],
  ],
  // At 2 each bracket's far arm ends (moved 2 out past their own side) keep
  // their caps half a unit inside the box.
  intensity: { min: 0.5, max: 2 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
