import type { CubicBezier } from "@/lib/engine";
import { SWING_EASE } from "@/lib/engine/runtime-constants.generated";
import type { IconMotionFile } from "@/lib/icons/source";

// bell: it rings. The body swings from its crown in a decaying ring; the
// clapper hangs from the same point, starts a beat later and swings a little
// further, so it trails each swing and strikes the rim. Every swing passes
// through rest and the last eases into it, so the ring ends on the static
// frame and a loop repeats it with no seam.
//
// Timing: a pendulum keeps its period as it decays, so the swings are evenly
// spaced. Struck at rest it leaves at full speed and slows to its first peak
// (a sine ease-out); every later leg runs peak to peak, or peak to rest, as a
// pendulum's sine in-out.
const STRUCK: CubicBezier = [0.61, 1, 0.88, 1];
const times = [0, 1 / 6, 2 / 6, 3 / 6, 4 / 6, 5 / 6, 1];
const ease = [STRUCK, SWING_EASE, SWING_EASE, SWING_EASE, SWING_EASE, SWING_EASE];

const motion: IconMotionFile = {
  parts: {
    body: { pivot: [12, 3] },
    clapper: { pivot: [12, 3] },
  },
  steps: [
    [
      { part: "body", keyframes: { rotate: [0, 10, -8, 5.5, -3, 1.2, 0] }, times, ease, duration: 0.8 },
      { part: "clapper", keyframes: { rotate: [0, 12.5, -10, 7, -3.8, 1.5, 0] }, times, ease, duration: 0.8, delay: 0.06 },
    ],
  ],
  // Past 1.5 a swing would carry the rim's stroke out of the 24×24 box (the
  // source check measures it).
  intensity: { min: 0.5, max: 1.5 },
  seamless: true,
  // It scales and loops; its defaults are every icon's.
  dials: { intensity: true, loop: true },
};

export default motion;
