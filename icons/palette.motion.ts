import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// palette: a painter holds it. The whole palette (board and paint dabs, one
// part) is the actor; there is no stage. It is held by the thumb through its
// thumb hole, so it turns about the hole ([13.5, 18]): the painter tips it
// toward themself (anticlockwise, the top leaning left) to look at the paint,
// holds it there a beat, and brings it back level, a hair past and settled.
// A rotation only, so no stroke changes weight.
//
// Told apart from banknote's rock (a flicked note tipping side to side,
// smaller each time): one deliberate tilt, a hold, and a return.
//
// Timing: an in-out tilt (a hand moves it), a hold, an in-out return that
// passes rest by a degree and an ease-out settle onto the static frame, so a
// loop tilts again with no seam.
const TILT: CubicBezier = [0.45, 0, 0.4, 1];
const HOLD: CubicBezier = [0.4, 0, 0.6, 1];
const RETURN: CubicBezier = [0.45, 0, 0.4, 1];
const SETTLE: CubicBezier = [0.3, 0.7, 0.3, 1];

const motion: IconMotionFile = {
  parts: {
    palette: { pivot: [13.5, 18] },
  },
  steps: [
    [
      {
        part: "palette",
        keyframes: { rotate: [0, -8, -7.5, 1, 0] },
        times: [0, 0.35, 0.5, 0.84, 1],
        ease: [TILT, HOLD, RETURN, SETTLE],
        duration: 0.8,
      },
    ],
  ],
  intensity: { min: 0.5, max: 1.5 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
