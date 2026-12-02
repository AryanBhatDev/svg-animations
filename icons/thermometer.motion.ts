import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// thermometer: it warms. The mercury (one line from deep in the bulb up the
// tube) is the actor; the glass (tube and bulb, one outline) is the stage and
// holds still. The mercury rises 2 up the tube, holds a beat at the warmer
// reading, and settles back down to where it was.
//
// The column moves whole (a translate), so its line keeps its weight: no
// scale thickens the stroke or stretches its caps. Its foot starts 1 above the
// bulb's floor, so even at full rise it is still inside the bulb and the
// column reads as mercury climbing out of it, not a stick lifting.
//
// Timing: a reading climbs and settles smoothly, so both legs are in-out (the
// climb a little quicker than the fall back) with a short hold at the top.
// The track ends at rest, so a loop warms again with no seam.
const CLIMB: CubicBezier = [0.45, 0, 0.25, 1];
const HOLD: CubicBezier = [0, 0, 1, 1];
const SETTLE: CubicBezier = [0.4, 0, 0.3, 1];

const motion: IconMotionFile = {
  parts: {
    mercury: { pivot: [12, 18.5] },
  },
  steps: [
    [
      {
        part: "mercury",
        keyframes: { y: [0, -2, -2, 0] },
        times: [0, 0.4, 0.55, 1],
        ease: [CLIMB, HOLD, SETTLE],
        duration: 0.85,
      },
    ],
  ],
  // At 1.75 the column's top cap stays 2 under the tube's inner top.
  intensity: { min: 0.5, max: 1.75 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
