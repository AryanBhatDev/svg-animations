import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// umbrella: it is opened. The shaft, the hook and the tip are the stage and
// hold still; the canopy is the actor, as two halves (each half of the dome
// with its own scallops, meeting on the shaft), both hinged at the tip
// ([12, 3]) where the ribs meet. It starts on the static frame, open: the
// halves fold down against the shaft, the umbrella closed, then spring open
// again, the ribs flung out a little past open and settling, ending on the
// open static art.
//
// Rigid halves turning about the tip keep every stroke's weight; folded, the
// scallops cross over the shaft like gathered cloth.
//
// Timing: the fold is quick and gathers (an in-out), a short hold closed,
// then the push open is an impulse (a steep ease-out) a few degrees past
// open, and the ribs settle back onto the static frame, so a loop repeats
// with no seam. Closed is closed: the fold is not scaled, so there is no
// Intensity dial.
const FOLD: CubicBezier = [0.5, 0, 0.5, 1];
const HOLD: CubicBezier = [0, 0, 1, 1];
const OPEN: CubicBezier = [0.16, 1, 0.3, 1];
const SETTLE: CubicBezier = [0.4, 0, 0.3, 1];

const times = [0, 0.3, 0.42, 0.8, 1];
const ease = [FOLD, HOLD, OPEN, SETTLE];

const motion: IconMotionFile = {
  parts: {
    left: { pivot: [12, 3] },
    right: { pivot: [12, 3] },
  },
  steps: [
    [
      { part: "left", keyframes: { rotate: [0, -30, -30, 3, 0] }, times, ease, duration: 0.9 },
      { part: "right", keyframes: { rotate: [0, 30, 30, -3, 0] }, times, ease, duration: 0.9 },
    ],
  ],
  seamless: true,
  dials: { intensity: false, loop: true },
};

export default motion;
