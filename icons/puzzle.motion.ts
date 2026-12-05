import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// puzzle: a piece is snapped in. Two jigsaw pieces, each with an outer knob
// (the left piece's on top, the right piece's underneath), interlock along
// the middle edge: the left piece's tab sits in the right piece's socket. The
// left piece is the stage and holds still; the right piece is the actor. It
// is picked up off the table (lifted towards you: it grows a little), held,
// then pressed down into place with a click: a small squash under the thumb
// and a settle.
//
// The pivot is the tab's own centre, [13.2, 12]: the socket is a circle about
// it, so as the piece grows and squashes the socket stays concentric with the
// tab and its outline never cuts across it (sliding a necked tab out
// sideways, or tipping the piece, would). Elsewhere the shared edge only
// moves a fraction of a unit (under 0.2 at intensity 1.5), inside the stroke
// it shares with the left piece. The stroke grows with the lifted piece (10%
// at intensity 1): a piece nearer the eye.
//
// Timing: an ease-out lift, a hold, an ease-in press (falling into the
// click), and an ease-out settle onto the static frame, so a loop repeats
// with no seam.
const LIFT: CubicBezier = [0.25, 0.6, 0.35, 1];
const HOLD: CubicBezier = [0.45, 0, 0.55, 1];
const PRESS: CubicBezier = [0.55, 0, 0.9, 0.6];
const SETTLE: CubicBezier = [0.2, 0.7, 0.3, 1];

const motion: IconMotionFile = {
  parts: {
    piece: { pivot: [13.2, 12] },
  },
  steps: [
    [
      {
        part: "piece",
        keyframes: { scale: [1, 1.1, 1.1, 0.96, 1] },
        times: [0, 0.34, 0.5, 0.74, 1],
        ease: [LIFT, HOLD, PRESS, SETTLE],
        duration: 0.8,
      },
    ],
  ],
  // At 1.5 the lifted piece's far corner (stroke included) stays over a unit
  // inside the box.
  intensity: { min: 0.5, max: 1.5 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
