import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// usb: it is plugged into a port. The connector (body, metal shell with its two
// contact windows, and a cable stub, one part) is the actor; the cable behind
// it is the stage and holds still. The stub runs back into the static cable and
// overlaps it at rest, so the cable stays one unbroken line while the connector
// moves (same-colour overlap is invisible). It pushes forward the way the
// shell points, stops with a small click that knocks it back a hair, then
// draws back past rest and settles. Sideways and with no hold in a socket, so
// it is not plug's push up into its plate. A translate only, so no stroke
// changes weight.
//
// Timing: an ease-in push (it arrives with speed, the click), a quick
// ease-out knock back, an in-out draw back past rest and a settle onto the
// static frame, so a loop repeats with no seam.
const PUSH: CubicBezier = [0.55, 0, 0.75, 0.6];
const CLICK: CubicBezier = [0.16, 1, 0.3, 1];
const DRAW: CubicBezier = [0.45, 0, 0.35, 1];
const SETTLE: CubicBezier = [0.3, 0.7, 0.3, 1];

const motion: IconMotionFile = {
  parts: {
    connector: { pivot: [12, 12] },
  },
  steps: [
    [
      {
        part: "connector",
        keyframes: { x: [0, 1.5, 1.2, -0.15, 0] },
        times: [0, 0.32, 0.44, 0.82, 1],
        ease: [PUSH, CLICK, DRAW, SETTLE],
        duration: 0.75,
      },
    ],
  ],
  // At 1.6 the shell's tip (stroke included) reaches 21.6 and the stub still
  // overlaps the static cable.
  intensity: { min: 0.5, max: 1.6 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
