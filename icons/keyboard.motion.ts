import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// keyboard: someone types. Three letter keys and the space bar (one part
// each) are the actors; the case and the other keys are the stage and hold
// still. A short word is typed: three keys tap down in a quick run, a beat
// apart and in no straight line (the way fingers find letters), then the
// thumb hits the space bar, a little harder and slower. Each key springs back
// up a hair past rest and settles. That is calculator's press (all its keys at
// once) told apart: a keyboard is for typing. Seen from the front, a press
// reads as the key dipping. A translate only, so no stroke changes weight.
//
// Timing: each tap is a quick ease-out press, an in-out spring that passes
// rest and a settle onto the static frame. The run is 0.8 s long and every
// key ends at rest, so a loop types on with no seam.
const PRESS: CubicBezier = [0.2, 0.7, 0.4, 1];
const SPRING: CubicBezier = [0.45, 0, 0.35, 1];
const SETTLE: CubicBezier = [0.3, 0.7, 0.3, 1];

const tap = (part: string, delay: number, depth: number, duration: number) => ({
  part,
  keyframes: { y: [0, depth, -0.1 * depth, 0] },
  times: [0, 0.3, 0.7, 1],
  ease: [PRESS, SPRING, SETTLE],
  duration,
  delay,
});

const motion: IconMotionFile = {
  parts: {
    "key-a": { pivot: [8.5, 12.25] },
    "key-b": { pivot: [13.75, 9.25] },
    "key-c": { pivot: [15.5, 12.25] },
    space: { pivot: [12, 15.25] },
  },
  steps: [
    [
      tap("key-a", 0, 0.5, 0.3),
      tap("key-b", 0.12, 0.5, 0.3),
      tap("key-c", 0.24, 0.5, 0.3),
      tap("space", 0.42, 0.6, 0.38),
    ],
  ],
  // At 2 the space bar dips 1.2: its stroke stays 0.55 clear of the case's
  // bottom edge stroke, and each key's dot stays 1 clear of the row below.
  intensity: { min: 0.5, max: 2 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
