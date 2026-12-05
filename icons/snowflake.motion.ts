import type { CubicBezier } from "@/lib/engine";
import { DRAW_EASE } from "@/lib/engine/runtime-constants.generated";
import type { IconMotionFile } from "@/lib/icons/source";

// snowflake: the crystal grows out from its centre.
//
// The flake (six arms, each with a pair of side branches) is the actor and
// the whole icon; there is no stage. Its focal point is the centre, [12, 12],
// and every movement of the cycle runs outward from it to the arm tips, the
// way a crystal forms: nothing ever travels back towards the centre.
//
// So that each stroke runs from the centre, every arm is three strokes that
// all start at [12, 12]: the arm itself out to its tip (9 long), and one per
// side branch, out along the arm to the branch point and then along the
// branch (6 + 3 = 9 long). All 18 are single subpaths of the same length,
// cleared and drawn at once with the same ease, so the three strokes of an
// arm lie on top of each other up to the branch point and fork there into
// the arm's tip and its two branches, which reach their ends together. At
// rest the overlapping strokes are exactly the static art.
//
// It starts on the static frame: the finished flake opens at its centre and
// streams out off its tips (an onward retract: cleared from the centre
// outward, the way it draws, never pulled back in), and as the last of it
// leaves the tips the new flake grows out of the centre, ending on the
// finished flake, so a loop repeats with no seam.
//
// Timing: the clearing starts gently off the rest frame and gathers speed
// (an ease-in, 0.2 s), handing straight on to the growth, which is quick off
// the centre and slows as the tips form (the draw ease, 0.6 s), 0.8 s in all.
// Told from cloud-snow (its flakes drift down on a sway): here the flake
// itself forms, in place.
const CLEAR: CubicBezier = [0.55, 0, 1, 0.45];

const motion: IconMotionFile = {
  parts: {
    flake: { pivot: [12, 12] },
  },
  steps: [
    [{ part: "flake", draw: true, retract: { duration: 0.2, ease: CLEAR, onward: true }, duration: 0.6, ease: DRAW_EASE }],
  ],
  seamless: true,
  // A draw has no amplitude to scale.
  dials: { intensity: false, loop: true },
};

export default motion;
