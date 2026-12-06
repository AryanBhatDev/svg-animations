import type { CubicBezier } from "@/lib/engine";
import { SWING_EASE } from "@/lib/engine/runtime-constants.generated";
import type { IconMotionFile } from "@/lib/icons/source";

// git-branch: a branch grows off the trunk. The branch (its tip node and the
// arc down into the fork) is the actor; the trunk and the fork node are the
// stage and hold still. The branch swings out from the trunk about the fork
// node's centre, springs back past rest a little, toward the trunk, and
// settles, like a limb flexing where it grows. The arc's end rides round the
// fork node's ring, so it stays joined on every frame. A turn, so no stroke
// changes weight.
//
// Distinct from git-merge: this one opens away from the trunk with a
// springy, decaying sway; git-merge is drawn in toward its trunk, holds and
// lets go, with no sway.
//
// Timing: the swing out is an impulse, fast and braking at its widest; the
// sway back and the settle are pendulum swings, and the last leg eases onto
// the static frame, so a loop repeats with no seam.
const OUT: CubicBezier = [0.2, 0.85, 0.3, 1];

const motion: IconMotionFile = {
  parts: {
    branch: { pivot: [6, 18] },
  },
  steps: [
    [
      {
        part: "branch",
        keyframes: { rotate: [0, 7, -1.5, 0.5, 0] },
        times: [0, 0.3, 0.6, 0.82, 1],
        ease: [OUT, SWING_EASE, SWING_EASE, SWING_EASE],
        duration: 0.75,
      },
    ],
  ],
  // At 1.5 the tip node (stroke included) is half a unit inside the box's
  // right side.
  intensity: { min: 0.5, max: 1.5 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
