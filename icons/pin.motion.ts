import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// pin: a pushpin is pressed in. The head is the actor; the needle's point is
// held in the surface, which is implied under it. The head is pushed a unit
// down towards the surface and the needle sinks into it: the needle stays
// planted at its point, [12, 20.75], and only shortens along its own length
// (an axis scale), so its top stays tucked under the head's base and its
// stroke keeps its width. Then the head springs back up a hair past its
// place and settles. An axis scale squashes round caps too, so the point is
// a short fixed piece (a cap radius long) that holds still, and the scaled
// needle's ends are tucked a cap radius in: its bottom cap ends on the
// point's centre, under the fixed piece, and its top cap on the head base's
// centre line (20.75 - 4s at scale s, where the base is), at any scale.
//
// Told apart from map-pin (it hops up and drops onto its point): this one is
// pushed down, the needle going in.
//
// Timing: the press is an ease-in that lands firm, a short hold under the
// thumb, a spring back up (an ease-out) a hair past rest, and a settle onto
// the static frame, so a loop repeats with no seam. The head's travel and the
// needle's scale share keys (the needle is 4 long, so a 1-unit press is a
// scale of 0.75).
const PRESS: CubicBezier = [0.55, 0, 0.75, 0.6];
const HOLD: CubicBezier = [0, 0, 1, 1];
const SPRING: CubicBezier = [0.2, 0.8, 0.35, 1];
const SETTLE: CubicBezier = [0.4, 0, 0.3, 1];

const NEEDLE = 4;
const press = [0, 1, 1, -0.12, 0];
const times = [0, 0.3, 0.42, 0.75, 1];
const ease = [PRESS, HOLD, SPRING, SETTLE];

const motion: IconMotionFile = {
  parts: {
    head: { pivot: [12, 16.75] },
    needle: { pivot: [12, 20.75] },
  },
  steps: [
    [
      { part: "head", keyframes: { y: press }, times, ease, duration: 0.65 },
      {
        part: "needle",
        keyframes: { scaleY: press.map((d) => (NEEDLE - d) / NEEDLE) },
        times,
        ease,
        duration: 0.65,
      },
    ],
  ],
  // At 1.5 the head goes down 1.5 and the needle is 2.5 long; the head's
  // top springs back to 0.7 inside the box.
  intensity: { min: 0.5, max: 1.5 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
