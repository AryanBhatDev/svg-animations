import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// cast: the picture is sent to the screen. The two waves are the actors; the
// source dot holds still and the screen is the stage, which reacts. The
// waves push out together from the corner, diagonally up and to the right,
// into the screen, and the screen takes the cast: on their arrival it gives
// a little the same way and settles back, after the waves.
//
// Told from wifi (three arcs ripple straight up one after another, nothing
// else moves): the waves travel diagonally into the screen together and the
// screen answers them.
//
// Timing: the push is an impulse (fast out, braking); the return is an
// in-out a touch past rest and a settle. The screen starts as the waves
// reach their furthest (delay 0.15 s) with a smaller, shorter give. Every
// track ends at rest, so a loop repeats with no seam.
const PUSH: CubicBezier = [0.16, 1, 0.3, 1];
const RETURN: CubicBezier = [0.45, 0, 0.55, 1];
const SETTLE: CubicBezier = [0.3, 0.7, 0.3, 1];
const times = [0, 0.3, 0.75, 1];
const ease = [PUSH, RETURN, SETTLE];
const out = (d: number) => [0, d, -d / 8, 0];
const up = (d: number) => out(d).map((v) => -v);

const motion: IconMotionFile = {
  parts: {
    inner: { pivot: [2.75, 19.75] },
    outer: { pivot: [2.75, 19.75] },
    screen: { pivot: [12, 12] },
  },
  steps: [
    [
      { part: "inner", keyframes: { x: out(0.9), y: up(0.9) }, times, ease, duration: 0.6 },
      { part: "outer", keyframes: { x: out(1.1), y: up(1.1) }, times, ease, duration: 0.6, delay: 0.03 },
      {
        part: "screen",
        keyframes: { x: [0, 0.5, 0], y: [0, -0.5, 0] },
        times: [0, 0.35, 1],
        ease: [PUSH, SETTLE],
        duration: 0.5,
        delay: 0.15,
      },
    ],
  ],
  // At 1.5 the screen's right and top edges (stroke included) reach a unit
  // and a quarter from the box's edges.
  intensity: { min: 0.5, max: 1.5 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
