import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// package: it hops and lands. The box is the actor. A squash can't be a scale
// here (a non-uniform scale thins the lid and thickens the sides), so the box
// is drawn as four rounded corners whose arms overlap along each side (two
// units each way; at rest the outline is one unbroken rounded rectangle) plus
// the tape strip over the lid's centre. It crouches (the lid sinks, the sides
// bulge), hops 2 up as a whole, falls back onto the floor, and squashes on
// landing: the lid drops 0.7 and the sides spread 0.35 each way, the corners
// sliding along their own sides, so every stroke keeps its weight. The floor
// line (the bottom corners) never sinks; the tape rides the lid.
//
// Timing: the crouch is an in-out; the hop leaves fast and slows at the top
// (an ease-out); the fall gathers speed into the floor (an ease-in); the
// squash is a quick give (an ease-out) and the recovery eases out onto the
// static frame, so a loop hops again with no seam.
const CROUCH: CubicBezier = [0.4, 0, 0.6, 1];
const HOP: CubicBezier = [0.2, 0.8, 0.35, 1];
const FALL: CubicBezier = [0.6, 0, 0.9, 0.5];
const GIVE: CubicBezier = [0.2, 0.7, 0.4, 1];
const RECOVER: CubicBezier = [0.3, 0.6, 0.3, 1];
const times = [0, 0.16, 0.44, 0.7, 0.8, 1];
const ease = [CROUCH, HOP, FALL, GIVE, RECOVER];
const duration = 0.75;
// The hop (every part), the lid's squash on top of it, and the sides' spread.
const top = [0, 0.4, -2, 0, 0.7, 0];
const floor = [0, 0, -2, 0, 0, 0];
const spread = [0, 0.2, 0, 0, 0.35, 0];
const left = spread.map((v) => -v);

const motion: IconMotionFile = {
  parts: {
    "top-left": { pivot: [4, 6] },
    "top-right": { pivot: [20, 6] },
    "bottom-right": { pivot: [20, 20] },
    "bottom-left": { pivot: [4, 20] },
    tape: { pivot: [12, 6] },
  },
  steps: [
    [
      { part: "top-left", keyframes: { x: left, y: top }, times, ease, duration },
      { part: "top-right", keyframes: { x: spread, y: top }, times, ease, duration },
      { part: "bottom-right", keyframes: { x: spread, y: floor }, times, ease, duration },
      { part: "bottom-left", keyframes: { x: left, y: floor }, times, ease, duration },
      { part: "tape", keyframes: { y: top }, times, ease, duration },
    ],
  ],
  // At 1.5 the hop lifts the lid 3 (its stroke 2.25 inside the top of the
  // box) and the squash still leaves the corners' arms overlapping.
  intensity: { min: 0.5, max: 1.5 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
