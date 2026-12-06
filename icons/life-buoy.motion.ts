import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// life-buoy: it floats. The ring (both circles and the four bands, one part)
// is the actor; the water is not drawn. A wave passes under it: it rides up a
// unit, tipping as the wave's front lifts one side, sinks back past its line
// a little, tipping the other way, and settles level where it floated.
// The bands show the tip; the rise and the tip are one motion, a float
// riding a wave.
//
// Timing: water is smooth, so every leg is a sine in-out and the legs are
// evenly spaced; the ride ends level and at rest, so a loop bobs on with no
// seam. A translate and a small rotate only, so no stroke changes weight.
// Told from the circle icons (their marks move inside a still ring): here
// the whole ring rides.
const WAVE: CubicBezier = [0.37, 0, 0.63, 1];
const times = [0, 0.3, 0.65, 0.85, 1];

const motion: IconMotionFile = {
  parts: {
    buoy: { pivot: [12, 12] },
  },
  steps: [
    [
      {
        part: "buoy",
        keyframes: { y: [0, -1, 0.5, -0.15, 0], rotate: [0, -5, 3.5, -1, 0] },
        times,
        ease: [WAVE, WAVE, WAVE, WAVE],
        duration: 0.9,
      },
    ],
  ],
  // At 2 the risen ring (stroke included) is half a unit inside the top of
  // the box.
  intensity: { min: 0.5, max: 2 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
