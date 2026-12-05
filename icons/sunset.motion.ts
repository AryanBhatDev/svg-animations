import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// sunset: the sun goes down to the horizon. The horizon line is the stage and
// holds still; the sun (its disc and the five rays of its upper half, one
// part) is the actor. No arrow: the sun's own sinking says which way the day
// goes. It sinks slowly and heavily down to the horizon, rests on it a beat,
// and is lifted back up to its place in the sky.
//
// The sun carries rays only above its middle, so on the horizon nothing
// crosses the line: at its lowest the disc stops 0.75 above it. A translate
// only, so no stroke changes weight.
//
// Timing: the sink is the long beat, slow to start and gathering into the
// horizon (an in-out weighted to the end); the lift back is short and eases
// onto the static frame, so a loop repeats with no seam. Told from sunrise
// (same art), which dips quickly and spends its time climbing.
const SINK: CubicBezier = [0.6, 0, 0.4, 1];
const HOLD: CubicBezier = [0, 0, 1, 1];
const BACK: CubicBezier = [0.4, 0, 0.3, 1];

const motion: IconMotionFile = {
  parts: {
    sun: { pivot: [12, 10.5] },
  },
  steps: [
    [
      {
        part: "sun",
        keyframes: { y: [0, 3.25, 3.25, 0] },
        times: [0, 0.6, 0.72, 1],
        ease: [SINK, HOLD, BACK],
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
