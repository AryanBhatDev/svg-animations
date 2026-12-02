import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// droplet: a drop of water lands. The drop is the actor and the whole icon;
// the floor it lands on is its rest position. It lifts 1.5, falls back onto
// its place, bounces a little off the landing and settles. The landing is the
// beat, so it lands on the static frame.
//
// The intent was "falls and squashes on landing", but a squash is a
// non-uniform scale that would thin and thicken the outline; the bounce off
// the floor says the same impact while the stroke keeps its weight (a
// translate only).
//
// Timing: thrown up it slows to its apex (ease-out), falls under gravity
// (ease-in, fast at the floor), rebounds a quarter of the way and drops back,
// easing onto rest. Told from cloud-rain (drops fall below the cloud and come
// back up, staggered): this drop goes up first and lands with a bounce.
const UP: CubicBezier = [0.25, 0.6, 0.4, 1];
const FALL: CubicBezier = [0.6, 0, 0.85, 0.4];
const REBOUND: CubicBezier = [0.2, 0.6, 0.4, 1];
const LAND: CubicBezier = [0.5, 0, 0.5, 1];

const motion: IconMotionFile = {
  parts: {
    drop: { pivot: [12, 20.75] },
  },
  steps: [
    [
      {
        part: "drop",
        keyframes: { y: [0, -1.5, 0, -0.4, 0] },
        times: [0, 0.38, 0.68, 0.84, 1],
        ease: [UP, FALL, REBOUND, LAND],
        duration: 0.75,
      },
    ],
  ],
  // At 1.5 the drop's tip rises to 0.25 under the box's top.
  intensity: { min: 0.5, max: 1.5 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
