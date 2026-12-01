import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// file: the dog-ear lifts. The folded corner is the actor; the page outline is
// the stage and holds still. The corner is folded along the page's diagonal
// edge (the hinge, from 14.25,3.25 to 18.75,7.75); lifting it towards the
// viewer brings its tip in along the hinge's normal, towards the hinge's
// middle, then it folds back down flat onto the page, a page being turned.
//
// A fold along a diagonal can't be one scale (scales run along the box's
// axes), so the dog-ear is two legs, each hung from its own hinge end: the
// side leg (vertical) turns on the top end and shortens along y, the bottom
// leg (horizontal) turns on the right end and shortens along x, mirrored.
// Each leg only shortens along its own length (a turn of under 22° before
// the axis scale), so its stroke keeps its weight (within ~5%), and the two
// tips stay on the fold's line of symmetry, meeting where the lifted corner's
// tip is (within a few hundredths of a unit on every frame).
//
// Timing: the corner flicks up (fast, slowing as it lifts), hangs a beat,
// and lays back down with an in-out onto the static frame, so a loop repeats
// with no seam.
const LIFT: CubicBezier = [0.2, 0.8, 0.35, 1];
const HANG: CubicBezier = [0.4, 0, 0.6, 1];
const LAY: CubicBezier = [0.5, 0, 0.35, 1];

const times = [0, 0.38, 0.55, 1];
const ease = [LIFT, HANG, LAY];

const motion: IconMotionFile = {
  parts: {
    fold: { pivot: [14.25, 3.25] },
    crease: { pivot: [18.75, 7.75] },
  },
  steps: [
    [
      {
        part: "fold",
        keyframes: { rotate: [0, -17.5, -18, 0], scaleY: [1, 0.735, 0.725, 1] },
        times,
        ease,
        duration: 0.75,
      },
      {
        part: "crease",
        keyframes: { rotate: [0, 17.5, 18, 0], scaleX: [1, 0.735, 0.725, 1] },
        times,
        ease,
        duration: 0.75,
      },
    ],
  ],
  // At 1.25 the corner stands two-thirds of the way up (its tip 1.7 from the
  // hinge's middle) and the legs' strokes are ~8% thinner; beyond that they
  // visibly thin.
  intensity: { min: 0.5, max: 1.25 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
