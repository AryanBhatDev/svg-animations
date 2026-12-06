import type { CubicBezier } from "@/lib/engine";
import { SWING_EASE } from "@/lib/engine/runtime-constants.generated";
import type { IconMotionFile } from "@/lib/icons/source";

// file-text: the text is set. The three lines of text are the actors; the
// page (outline and dog-ear) is the stage and holds still. Each line draws
// back towards the page's left edge, then slides in to its place, a hair
// past it, and settles, top to bottom a beat apart, like lines of type being
// set. Every line stays whole (a translate, no draw), so no stroke changes
// weight.
//
// Timing: the draw back is an in-out; the slide in is an impulse (fast,
// slowing as it arrives); the settle swings onto the static frame, so a loop
// repeats with no seam.
const BACK: CubicBezier = [0.45, 0, 0.55, 1];
const SLIDE: CubicBezier = [0.2, 0.85, 0.3, 1];
const line = (part: string, delay: number) => ({
  part,
  keyframes: { x: [0, -1.25, 0.15, 0] },
  times: [0, 0.35, 0.75, 1],
  ease: [BACK, SLIDE, SWING_EASE],
  duration: 0.6,
  delay,
});

const motion: IconMotionFile = {
  parts: {
    top: { pivot: [8.75, 10.75] },
    middle: { pivot: [8.75, 14] },
    bottom: { pivot: [8.75, 17.25] },
  },
  steps: [[line("top", 0), line("middle", 0.05), line("bottom", 0.1)]],
  // At 1.25 the lines' left caps come within half a unit of the page's
  // inner edge.
  intensity: { min: 0.5, max: 1.25 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
