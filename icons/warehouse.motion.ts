import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// warehouse: the roller door opens a little. The door (three slats, the
// lowest resting on the floor between the door posts) is the actor; the shed
// and the door frame are the stage and hold still. The door is hoisted 1.25
// straight up, so a gap opens under its bottom slat, holds a beat, drops back
// onto the floor and gives a small bounce as it lands.
//
// At high intensity the top slat rides up into the header, the way a roller
// door rolls into its drum; it never leaves the doorway. A translate only, so
// no stroke changes weight.
//
// Timing: the hoist is slow to start and coasts to a stop (a winch); the
// drop falls under its own weight (an ease-in) onto the floor; the bounce
// eases out onto the static frame, so a loop repeats with no seam. Told from
// home (the roof lifts) and archive (the lid lifts): the thing that rises is
// inside the frame and opens a gap at the floor.
const HOIST: CubicBezier = [0.45, 0, 0.25, 1];
const HOLD: CubicBezier = [0, 0, 1, 1];
const DROP: CubicBezier = [0.55, 0, 0.85, 0.45];
const BOUNCE: CubicBezier = [0.3, 0.8, 0.4, 1];
const SETTLE: CubicBezier = [0.4, 0, 0.2, 1];

const motion: IconMotionFile = {
  parts: {
    door: { pivot: [12, 20.25] },
  },
  steps: [
    [
      {
        part: "door",
        keyframes: { y: [0, -1.25, -1.25, 0, -0.2, 0] },
        times: [0, 0.38, 0.52, 0.76, 0.88, 1],
        ease: [HOIST, HOLD, DROP, BOUNCE, SETTLE],
        duration: 0.85,
      },
    ],
  ],
  // At 1.6 (a 2 lift) the top slat reaches the header and rolls under it.
  intensity: { min: 0.5, max: 1.6 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
