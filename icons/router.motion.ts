import type { CubicBezier } from "@/lib/engine";
import { SWING_EASE } from "@/lib/engine/runtime-constants.generated";
import type { IconMotionFile } from "@/lib/icons/source";

// router: it puts out a signal through its antennas. The two antennas are the
// actors, each hung from where it meets the box; the box (lights and port)
// is the stage and holds still. The antennas sway together, the same way at
// the same time, like a pair of whips flicked, and swing down to rest; the
// right one trails a beat. They only rotate about their feet, so no stroke
// changes weight and their feet never leave the box.
//
// Told from radio (one slanted antenna and waves pushing out): no waves,
// two upright antennas swaying as a pair.
//
// Timing: a decaying pendulum, evenly spaced keys, a struck first leg and a
// sine swing on every later one, ending at rest, so a loop repeats with no
// seam.
const STRUCK: CubicBezier = [0.16, 1, 0.3, 1];
const times = [0, 0.2, 0.4, 0.6, 0.8, 1];
const ease = [STRUCK, SWING_EASE, SWING_EASE, SWING_EASE, SWING_EASE];
const sway = [0, 9, -6, 3, -1, 0];

const motion: IconMotionFile = {
  parts: {
    "antenna-left": { pivot: [6.75, 13.25] },
    "antenna-right": { pivot: [17.25, 13.25] },
  },
  steps: [
    [
      { part: "antenna-left", keyframes: { rotate: sway }, times, ease, duration: 0.75 },
      { part: "antenna-right", keyframes: { rotate: sway }, times, ease, duration: 0.75, delay: 0.05 },
    ],
  ],
  // At 2 the tips lean 18° and stay well inside the box.
  intensity: { min: 0.5, max: 2 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
