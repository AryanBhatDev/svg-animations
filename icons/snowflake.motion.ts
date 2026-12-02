import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// snowflake: a crystal turning as it floats. The flake (six arms and their
// chevrons, one path) is the actor and the whole icon; there is no stage. It
// turns clockwise one arm's step, a sixth of a turn, about its centre,
// [12, 12], and lands where the next arm was.
//
// Every arm and chevron is on the 0.05 grid to within 0.006 of its exact
// six-fold copy, so a sixth turn lands on a frame identical to the static art,
// and the part is then put back at 0°. Each arm runs out from the centre and
// back (18 long), so its tip sits mid-subpath like sun's rays, and each
// chevron's two branches are 3 long at 60° to the arm: the path is 144 long,
// so the frame e2e's 240 arclength samples (every 0.6) land on every tip, at
// rest and after the turn alike.
//
// Timing: a floating crystal turns lazily, so the turn is a soft in-out,
// slower than sun's (0.85 s). Told from cloud-snow (its flakes drift down on a
// sway) and from sun (an eighth turn of rays round a still disc): here the
// whole crystal turns, in place. A turn never scales, so there is no
// Intensity dial; a loop keeps turning an arm at a time with no seam.
const DRIFT: CubicBezier = [0.45, 0, 0.35, 1];

const motion: IconMotionFile = {
  parts: {
    flake: { pivot: [12, 12], symmetry: 6 },
  },
  steps: [[{ part: "flake", keyframes: { turn: [0, 1 / 6] }, duration: 0.85, ease: DRIFT }]],
  seamless: true,
  dials: { intensity: false, loop: true },
};

export default motion;
