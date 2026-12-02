import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// hourglass: it is turned over to start again. The whole glass (both caps
// and both bulbs, one part) is the actor; there is no stage. It turns half a
// revolution clockwise about its waist ([12, 12]). The glass is two-fold
// symmetric (each bulb is the other turned 180°), so the half turn lands on
// the static frame exactly. Caps and bulbs are one path, so every shape (not
// just the whole) is the same after the half turn.
//
// Timing: a hand lifts it and turns it, so the turn is driven: it winds up
// from standstill and brakes as it is set down (an in-out, 0.8 s). A turn
// never scales, so there is no Intensity dial; every point of the glass lies
// within 11 of the waist, so no angle carries it out of the box.
const DRIVEN: CubicBezier = [0.65, 0, 0.35, 1];

const motion: IconMotionFile = {
  parts: {
    glass: { pivot: [12, 12], symmetry: 2 },
  },
  steps: [[{ part: "glass", keyframes: { turn: [0, 0.5] }, duration: 0.8, ease: DRIVEN }]],
  seamless: true,
  dials: { intensity: false, loop: true },
};

export default motion;
