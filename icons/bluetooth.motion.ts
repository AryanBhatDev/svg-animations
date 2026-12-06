import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// bluetooth: it pairs. The rune is the stage and holds still; the two dots
// beside it (the searching dots of a pairing screen, one part each) are the
// actors. They reach out to either side at once, looking for a partner, and
// come back in to the rune, landing a hair inside rest before they settle.
// Sideways and both ways at once, so it is neither wifi's ripple up, cast's
// push from a corner nor radio's waves to one side. A translate only, so no
// stroke changes weight.
//
// Timing: an ease-out reach, a short in-out return past rest and a settle
// onto the static frame, so a loop reaches out again with no seam.
const REACH: CubicBezier = [0.22, 1, 0.36, 1];
const BACK: CubicBezier = [0.45, 0, 0.55, 1];
const SETTLE: CubicBezier = [0.3, 0.7, 0.3, 1];
const times = [0, 0.38, 0.8, 1];
const ease = [REACH, BACK, SETTLE];

const motion: IconMotionFile = {
  parts: {
    "dot-left": { pivot: [4.5, 12] },
    "dot-right": { pivot: [19.5, 12] },
  },
  steps: [
    [
      { part: "dot-left", keyframes: { x: [0, -1.25, 0.15, 0] }, times, ease, duration: 0.7 },
      { part: "dot-right", keyframes: { x: [0, 1.25, -0.15, 0] }, times, ease, duration: 0.7 },
    ],
  ],
  // At 1.6 the dots (stroke included) reach 1.75 from the box's sides.
  intensity: { min: 0.5, max: 1.6 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
