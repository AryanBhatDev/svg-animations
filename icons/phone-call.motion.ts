import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// phone-call: a call is coming in. The two waves are the actors; the handset
// (phone's own) is the stage and holds still. The waves push out from the
// handset, up and to the right along their shared 45° radius from the centre
// [13, 11], and settle: the inner first, the outer a beat later and a little
// further, so the swell ripples out as a ring travels. Moving the arcs (rather
// than scaling them) keeps their weight.
//
// Timing: an ease-out push, an in-out return a touch past rest and a settle
// onto the static frame, so a loop repeats with no seam.
const PUSH: CubicBezier = [0.16, 1, 0.3, 1];
const RETURN: CubicBezier = [0.45, 0, 0.55, 1];
const SETTLE: CubicBezier = [0.3, 0.7, 0.3, 1];
const times = [0, 0.3, 0.75, 1];
const ease = [PUSH, RETURN, SETTLE];
// A push of d along the 45° diagonal is d/√2 in x and in -y.
const along = (d: number[]) => d.map((v) => Math.round((v / Math.SQRT2) * 1000) / 1000);
const inner = along([0, 0.7, -0.1, 0]);
const outer = along([0, 1, -0.14, 0]);

const motion: IconMotionFile = {
  parts: {
    inner: { pivot: [13, 11] },
    outer: { pivot: [13, 11] },
  },
  steps: [
    [
      {
        part: "inner",
        keyframes: { x: inner, y: inner.map((v) => -v) },
        times,
        ease,
        duration: 0.6,
      },
      {
        part: "outer",
        keyframes: { x: outer, y: outer.map((v) => -v) },
        times,
        ease,
        duration: 0.6,
        delay: 0.08,
      },
    ],
  ],
  // At 2 the outer wave moves 1.41 each way: its top cap (stroke included) is
  // over half a unit inside the top edge and its right cap 0.6 inside the
  // right edge.
  intensity: { min: 0.5, max: 2 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
