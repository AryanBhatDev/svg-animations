import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// mountain: clouds drift past the peaks. The mountains (the ground line, the
// far peak with its snow line and the near peak) are the stage and stand
// still; the actors are the two clouds in the sky: the larger `cloud` beside
// the far peak, over the near one, and the small `puff` up on the left. The
// wind carries both to the right and back, the far puff less than the near
// cloud (parallax, so the sky has depth). Neither crosses a peak: the cloud
// drifts away from the far peak's slope and stays well above the near peak;
// the puff stops over a unit clear of the summit.
//
// Timing: one slow sine in-out out and back, the puff a beat behind the
// cloud, each easing onto the static frame, so a loop repeats with no seam.
const DRIFT: CubicBezier = [0.45, 0, 0.55, 1];
const times = [0, 0.5, 1];
const ease = [DRIFT, DRIFT];

const motion: IconMotionFile = {
  parts: {
    cloud: { pivot: [17.1, 7.25] },
    puff: { pivot: [5.65, 5.35] },
  },
  steps: [
    [
      { part: "cloud", keyframes: { x: [0, 1.25, 0] }, times, ease, duration: 0.9 },
      { part: "puff", keyframes: { x: [0, 0.5, 0] }, times, ease, duration: 0.8, delay: 0.1 },
    ],
  ],
  // At 1.5 the cloud's right end (stroke included) is over a unit
  // inside the box, and the puff is still clear of the far peak's summit.
  intensity: { min: 0.5, max: 1.5 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
