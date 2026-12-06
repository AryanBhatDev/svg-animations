import type { CubicBezier } from "@/lib/engine";
import { SWING_EASE } from "@/lib/engine/runtime-constants.generated";
import type { IconMotionFile } from "@/lib/icons/source";

// git-merge: a branch is merged in. The side branch (its node and the arc up
// into the merge node) is the actor; the merge node and the main line are the
// stage and hold still. The side branch swings in toward the main line about
// the merge node's centre, drawn in faster as it goes, catches with a small
// give, holds there a beat, then is let go back to rest. The arc's end rides
// round the merge node's ring, so it stays joined on every frame. A turn, so
// no stroke changes weight.
//
// Distinct from git-branch: that one springs out away from its trunk and
// sways; this one is pulled in toward the trunk (an ease-in, like a magnet),
// holds and is released without swinging past rest.
//
// Timing: the pull is an ease-in that arrives with speed; the catch is a
// short ease-out; the hold is still; the release is an in-out that eases onto
// the static frame, so a loop repeats with no seam.
const PULL: CubicBezier = [0.55, 0, 0.85, 0.45];
const CATCH: CubicBezier = [0.2, 0.6, 0.4, 1];
const RELEASE: CubicBezier = [0.45, 0, 0.35, 1];

const motion: IconMotionFile = {
  parts: {
    branch: { pivot: [6, 6] },
  },
  steps: [
    [
      {
        part: "branch",
        keyframes: { rotate: [0, 7, 6.4, 6.4, 0] },
        times: [0, 0.36, 0.46, 0.6, 1],
        ease: [PULL, CATCH, SWING_EASE, RELEASE],
        duration: 0.85,
      },
    ],
  ],
  // At 1.5 the side node (stroke included) is half a unit inside the box's
  // bottom.
  intensity: { min: 0.5, max: 1.5 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
