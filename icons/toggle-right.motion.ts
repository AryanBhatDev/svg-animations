import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// toggle-right: the switch is flipped. The knob is the actor; the track is
// the stage and holds still. The knob sits in the track's right end (on);
// it is flicked across to the left end, concentric with that end's curve
// (6 units, exactly the distance between the two ends' centres), rests
// there a beat as off, and is flicked back on. It travels along the track's
// middle line, so it never touches the outline.
//
// Timing: a switch is flicked, so each move starts with a push and coasts
// into its end (a fast in, long out); the hold lets "off" read; the flick
// back eases onto the static frame, so a loop repeats with no seam. The move
// is exactly end to end, so intensity is fixed.
const FLICK: CubicBezier = [0.55, 0, 0.15, 1];
const HOLD: CubicBezier = [0, 0, 1, 1];

const motion: IconMotionFile = {
  parts: {
    knob: { pivot: [15, 12] },
  },
  steps: [
    [
      {
        part: "knob",
        keyframes: { x: [0, -6, -6, 0] },
        times: [0, 0.36, 0.56, 1],
        ease: [FLICK, HOLD, FLICK],
        duration: 0.8,
      },
    ],
  ],
  seamless: true,
  dials: { intensity: false, loop: true },
};

export default motion;
