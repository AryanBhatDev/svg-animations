import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// sunrise: the sun comes up over the horizon. The horizon line is the stage
// and holds still; the sun (its disc and the five rays of its upper half, one
// part) is the actor. No arrow: the sun's own climb says which way the day
// goes. It starts on the static frame, up in the sky: it first dips down to
// the horizon, quickly, as if still in the dawn, rests there a beat, then
// climbs slowly up into the sky, a touch past its place, and settles there.
//
// The sun carries rays only above its middle, so on the horizon nothing
// crosses the line: at its lowest the disc stops 0.75 above it. A translate
// only, so no stroke changes weight.
//
// Timing: the dip is short (an in-out, a fifth of the cycle), the climb is
// the long, slow beat that coasts up (a gentle ease-out), and the last leg
// eases onto the static frame, so a loop repeats with no seam. Told from
// sunset (same art), which spends its time sinking and comes back up quickly.
const DIP: CubicBezier = [0.5, 0, 0.5, 1];
const HOLD: CubicBezier = [0, 0, 1, 1];
const CLIMB: CubicBezier = [0.35, 0, 0.25, 1];
const SETTLE: CubicBezier = [0.4, 0, 0.3, 1];

const motion: IconMotionFile = {
  parts: {
    sun: { pivot: [12, 10.5] },
  },
  steps: [
    [
      {
        part: "sun",
        keyframes: { y: [0, 3.25, 3.25, -0.3, 0] },
        times: [0, 0.2, 0.3, 0.85, 1],
        ease: [DIP, HOLD, CLIMB, SETTLE],
        duration: 0.95,
      },
    ],
  ],
  // At 1.1 the disc's lowest edge still stops 0.4 above the horizon's stroke.
  intensity: { min: 0.5, max: 1.1 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
