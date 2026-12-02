import type { CubicBezier } from "@/lib/engine";
import { SWING_EASE } from "@/lib/engine/runtime-constants.generated";
import type { IconMotionFile } from "@/lib/icons/source";

// git-fork: a repository is forked into two. The two tines (each a top node
// and its arm down to the fork point) are the actors; the stem and the source
// node below are the stage and hold still. Both tines hinge at the fork point
// ([12, 12], where their arms meet the stem) and spread apart together, the
// copy splitting off, hold open a beat, then close back, carrying a hair past
// rest before they settle. Each arm's end sits on the pivot, so the fork stays
// joined on every frame. A turn, so no stroke changes weight.
//
// Told apart from git-branch (one branch springs out and sways) and git-merge
// (one branch is pulled in toward the trunk): here two equal tines open
// symmetrically about the stem.
//
// Timing: the spread is an impulse that brakes at its widest; the hold is the
// split; the close is an in-out and the last leg eases onto the static frame,
// so a loop repeats with no seam.
const SPREAD: CubicBezier = [0.2, 0.85, 0.3, 1];
const HOLD: CubicBezier = [0, 0, 1, 1];
const CLOSE: CubicBezier = [0.45, 0, 0.35, 1];
const times = [0, 0.3, 0.45, 0.82, 1];
const ease = [SPREAD, HOLD, CLOSE, SWING_EASE];
const left = [0, -8, -8, 0.8, 0];
const right = left.map((v) => -v);

const motion: IconMotionFile = {
  parts: {
    "tine-left": { pivot: [12, 12] },
    "tine-right": { pivot: [12, 12] },
  },
  steps: [
    [
      { part: "tine-left", keyframes: { rotate: left }, times, ease, duration: 0.75 },
      { part: "tine-right", keyframes: { rotate: right }, times, ease, duration: 0.75 },
    ],
  ],
  // At 1.5 the tines open 12°: the nodes (stroke included) stay over a unit
  // inside the box's sides.
  intensity: { min: 0.5, max: 1.5 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
