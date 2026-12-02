import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// wand: a spell is cast. The wand (the stick) is the actor, held at its
// handle end ([3.75, 20.25]); the four rays round its tip are the spell. The
// wand draws back a touch, flicks down (clockwise, tip toward the lower
// right, where nothing stands in its way), checks there for a beat and lifts
// back to point at the rays again. As the flick peaks the rays flare out a
// little along their own lengths and settle: the spell going off, a reaction
// that starts after the flick and is smaller and shorter than it. Turns and
// translates only, so no stroke changes weight.
//
// Told apart from message-forward's cast (a flick up from the foot of a
// curve that settles with a swing): the wand snaps down, holds and is lifted
// back with no overshoot, and the rays answer it.
//
// Timing: an in-out wind-up, an impulse flick, a short recoil, an in-out
// lift back onto the static frame; the rays push out on an impulse and
// settle, ending well before the wand does. Every track ends at rest, so a
// loop casts again with no seam.
const WIND: CubicBezier = [0.45, 0, 0.55, 1];
const FLICK: CubicBezier = [0.16, 1, 0.3, 1];
const RECOIL: CubicBezier = [0.3, 0, 0.4, 1];
const LIFT: CubicBezier = [0.45, 0, 0.25, 1];
const FLARE: CubicBezier = [0.16, 1, 0.3, 1];
const BACK: CubicBezier = [0.45, 0, 0.35, 1];
const SETTLE: CubicBezier = [0.3, 0.7, 0.3, 1];

const S = Math.SQRT1_2;
const flare = (part: string, ux: number, uy: number) => {
  const d = [0, 0.6, -0.08, 0];
  const round = (v: number) => Math.round(v * 100) / 100 || 0;
  return {
    part,
    keyframes: { x: d.map((v) => round(v * ux)), y: d.map((v) => round(v * uy)) },
    times: [0, 0.35, 0.75, 1],
    ease: [FLARE, BACK, SETTLE],
    duration: 0.4,
    delay: 0.3,
  };
};

const motion: IconMotionFile = {
  parts: {
    wand: { pivot: [3.75, 20.25] },
    "ray-up": { pivot: [16, 4.25] },
    "ray-left": { pivot: [13.25, 5.25] },
    "ray-right": { pivot: [18.75, 5.25] },
    "ray-side": { pivot: [19.75, 8] },
  },
  steps: [
    [
      {
        part: "wand",
        keyframes: { rotate: [0, -3, 10, 8.5, 0] },
        times: [0, 0.18, 0.42, 0.56, 1],
        ease: [WIND, FLICK, RECOIL, LIFT],
        duration: 0.75,
      },
      flare("ray-up", 0, -1),
      flare("ray-left", -S, -S),
      flare("ray-right", S, -S),
      flare("ray-side", 1, 0),
    ],
  ],
  // At 1.5 the flick reaches 15° (the tip passes about 3.6 below its rest, clear of
  // everything) and the top ray's cap comes within about 1.6 of the box's top.
  intensity: { min: 0.5, max: 1.5 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
