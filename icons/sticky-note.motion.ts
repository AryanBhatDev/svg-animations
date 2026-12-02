import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// sticky-note: the note is stuck on. The note (outline and folded corner,
// one part) is the actor; the surface it sticks to is the unseen stage. It
// is lifted off towards the viewer (it grows a little and tilts, held by one
// corner), then pressed back on: it lands flat, squashes a hair smaller as
// the thumb presses it down, and comes to rest stuck. A uniform scale of at
// most 4% plus a small turn, so strokes keep their weight to within a few
// percent.
//
// Told apart from file (its dog-ear lifts and lays back down): the whole
// note moves, because sticking it on is what a sticky note is for.
//
// Timing: an in-out lift, a quicker ease-in press into the surface (the
// impact), a spring back a hair past rest and an ease-out onto the static
// frame, so a loop repeats with no seam.
const LIFT: CubicBezier = [0.45, 0, 0.3, 1];
const PRESS: CubicBezier = [0.55, 0, 0.85, 0.6];
const SPRING: CubicBezier = [0.2, 0.7, 0.4, 1];
const SETTLE: CubicBezier = [0.3, 0.7, 0.3, 1];

const motion: IconMotionFile = {
  parts: {
    note: { pivot: [12, 12] },
  },
  steps: [
    [
      {
        part: "note",
        keyframes: { scale: [1, 1.04, 0.975, 1.005, 1], rotate: [0, -3, 0, 0, 0] },
        times: [0, 0.4, 0.6, 0.8, 1],
        ease: [LIFT, PRESS, SPRING, SETTLE],
        duration: 0.75,
      },
    ],
  ],
  // At 1.5 the lifted note (6% larger, turned 4.5°) still sits inside the box.
  intensity: { min: 0.5, max: 1.5 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
