import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// circle-dot: the option is selected. The dot is the actor; the ring is the
// stage and holds still. The dot is a solid disc (two stroked circles that
// overlap into one, radius 2), so scaling it never shows a stroke getting
// heavier or lighter: it is a filled mark growing and shrinking. It sinks to
// half its size, as if the press took it, then pops out past full size and
// settles, the way a radio button fills when it is chosen.
//
// Told apart from git-commit (a ring pops 12%, stroke and all) and server
// (lights switch off and on): a solid dot that dips and swells.
//
// Timing: the dip is a quick in-out, the pop an impulse, the settle eases
// onto the static frame, so a loop repeats with no seam.
const DIP: CubicBezier = [0.45, 0, 0.55, 1];
const POP: CubicBezier = [0.16, 1, 0.3, 1];
const SETTLE: CubicBezier = [0.3, 0.6, 0.3, 1];

const motion: IconMotionFile = {
  parts: {
    dot: { pivot: [12, 12] },
  },
  steps: [
    [
      {
        part: "dot",
        keyframes: { scale: [1, 0.5, 1.25, 0.95, 1] },
        times: [0, 0.25, 0.55, 0.8, 1],
        ease: [DIP, POP, DIP, SETTLE],
        duration: 0.6,
      },
    ],
  ],
  // At 1.6 the dot dips to 0.2 (a speck, never gone) and pops to 1.4, radius
  // 2.8, well inside the ring.
  intensity: { min: 0.5, max: 1.6 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
