import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// mic: it picks up a voice. The capsule is the actor; the cradle, stem and
// base are the stand (the stage) and hold still. The capsule bobs a little in
// its cradle, dipping as the voice reaches it, springing back up past its
// rest and settling, the way a mic on a shock mount gives. Pure translation;
// the capsule never reaches the cradle's bottom or sides.
//
// Timing: a quick dip (ease-out impulse), an in-out rebound past rest and a
// settle onto the static frame, so a loop repeats with no seam.
const DIP: CubicBezier = [0.16, 1, 0.3, 1];
const REBOUND: CubicBezier = [0.45, 0, 0.55, 1];
const SETTLE: CubicBezier = [0.3, 0.7, 0.3, 1];

const motion: IconMotionFile = {
  parts: {
    capsule: { pivot: [12, 13.5] },
  },
  steps: [
    [
      {
        part: "capsule",
        keyframes: { y: [0, 0.75, -0.4, 0.12, 0] },
        times: [0, 0.22, 0.55, 0.8, 1],
        ease: [DIP, REBOUND, REBOUND, SETTLE],
        duration: 0.7,
      },
    ],
  ],
  // At 2 the capsule's bottom stroke comes within a unit of the cradle's.
  intensity: { min: 0.5, max: 2 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
