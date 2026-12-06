import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// podcast: a show goes out on air. The four sound rings (an inner and an
// outer arc each side) are the actors; the mic (capsule, stem and base) is
// the stage and holds still. The rings push out sideways from the mic, both
// sides at once, mirrored, the inner first and the outer a beat later and a
// little further, so the sound is seen spreading from the voice; then they
// come back a touch past rest and settle. Moving the rings (rather than
// scaling them) keeps their weight.
//
// Told from wifi (arcs ripple straight up over a dot), radio (two waves go
// out one side from an antenna's tip) and rss (arcs swell in place about a
// corner dot): here the rings open out to both sides of a mic, as a speaker
// is heard all round.
//
// Timing: an ease-out push, an in-out return a touch past rest and a settle
// onto the static frame, so a loop repeats with no seam.
const PUSH: CubicBezier = [0.16, 1, 0.3, 1];
const RETURN: CubicBezier = [0.45, 0, 0.55, 1];
const SETTLE: CubicBezier = [0.3, 0.7, 0.3, 1];
const times = [0, 0.3, 0.75, 1];
const ease = [PUSH, RETURN, SETTLE];
const out = (d: number) => ({ x: [0, d, -d / 8, 0] });

const motion: IconMotionFile = {
  parts: {
    "inner-left": { pivot: [12, 8] },
    "inner-right": { pivot: [12, 8] },
    "outer-left": { pivot: [12, 8] },
    "outer-right": { pivot: [12, 8] },
  },
  steps: [
    [
      { part: "inner-left", keyframes: out(-0.6), times, ease, duration: 0.6 },
      { part: "inner-right", keyframes: out(0.6), times, ease, duration: 0.6 },
      { part: "outer-left", keyframes: out(-1), times, ease, duration: 0.6, delay: 0.1 },
      { part: "outer-right", keyframes: out(1), times, ease, duration: 0.6, delay: 0.1 },
    ],
  ],
  // At 2 the outer rings' outer edges (stroke included) stay over a unit
  // inside the box.
  intensity: { min: 0.5, max: 2 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
