import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// camera: the shutter fires. The shutter button is pressed, and as it
// bottoms out the aperture in the lens snaps shut and opens again: one
// exposure. The body and the lens ring are the stage and hold still.
//
// Timing: the press is a quick push (a snap) and a springy return; the
// aperture closes on the press's impact, fast (an ease-in, blades snapping
// shut), and opens slower, coasting to the static frame (an ease-out). The
// whole exposure ends at rest, so a loop fires again with no seam.
const PRESS: CubicBezier = [0.3, 0, 0.6, 1];
const RETURN: CubicBezier = [0.22, 1, 0.36, 1];
const SHUT: CubicBezier = [0.5, 0, 0.9, 0.6];

const motion: IconMotionFile = {
  parts: {
    button: { pivot: [17.5, 4.75] },
    aperture: { pivot: [12, 13.5] },
  },
  steps: [
    [
      {
        part: "button",
        keyframes: { y: [0, 0.5, 0] },
        times: [0, 0.35, 1],
        ease: [PRESS, RETURN],
        duration: 0.3,
      },
      {
        part: "aperture",
        keyframes: { scale: [1, 0.2, 1] },
        times: [0, 0.25, 1],
        ease: [SHUT, RETURN],
        duration: 0.42,
        delay: 0.1,
      },
    ],
  ],
  // Past 1.25 the aperture would shrink through nothing and turn inside out.
  intensity: { min: 0.5, max: 1.25 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
