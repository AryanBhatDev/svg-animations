import type { CubicBezier } from "@/lib/engine";
import { SWING_EASE } from "@/lib/engine/runtime-constants.generated";
import type { IconMotionFile } from "@/lib/icons/source";

// radio: it broadcasts. The antenna and the two waves at its tip are the
// actors; the set (cabinet, speaker, dial) is the stage and holds still.
// Cause, then effect: the antenna flicks on its foot and sways back, and as
// it swings the waves push out from its tip, away to the right, together,
// the outer reaching further so the two spread apart (a stagger would run
// the inner wave into the outer). Moving the waves (rather than scaling
// them) keeps their weight; the antenna only rotates about its foot, so it
// never leaves the cabinet.
//
// Told from wifi (three arcs ripple straight up over a dot) and cast (two
// waves push diagonally into a screen, which answers): here a swaying
// antenna sends two waves out sideways from its tip.
//
// Timing: the antenna's sway is a decaying pendulum (struck, then sine
// swings); the waves' push is an impulse, then an in-out return a touch past
// rest and a settle. Every track ends at rest, so a loop repeats with no
// seam.
const STRUCK: CubicBezier = [0.16, 1, 0.3, 1];
const PUSH: CubicBezier = [0.16, 1, 0.3, 1];
const RETURN: CubicBezier = [0.45, 0, 0.55, 1];
const SETTLE: CubicBezier = [0.3, 0.7, 0.3, 1];
const times = [0, 0.3, 0.75, 1];
const ease = [PUSH, RETURN, SETTLE];
// Out along the waves' axis, 5° below the horizontal.
const out = (d: number) => ({ x: [0, d, -d / 8, 0], y: [0, d * 0.09, (-d * 0.09) / 8, 0] });

const motion: IconMotionFile = {
  parts: {
    antenna: { pivot: [7.5, 10.25] },
    inner: { pivot: [12.75, 4.75] },
    outer: { pivot: [12.75, 4.75] },
  },
  steps: [
    [
      {
        part: "antenna",
        keyframes: { rotate: [0, -6, 4, -1.5, 0] },
        times: [0, 0.25, 0.5, 0.75, 1],
        ease: [STRUCK, SWING_EASE, SWING_EASE, SWING_EASE],
        duration: 0.7,
      },
      { part: "inner", keyframes: out(1), times, ease, duration: 0.55, delay: 0.1 },
      { part: "outer", keyframes: out(1.5), times, ease, duration: 0.55, delay: 0.1 },
    ],
  ],
  // At 1.75 the outer wave's top (stroke included) stays inside the box.
  intensity: { min: 0.5, max: 1.75 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
