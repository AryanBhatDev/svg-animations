import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// gamepad: it rumbles. The whole controller (body, d-pad and buttons, one
// part) is the actor. A rumble motor is a spinning off-centre weight, so the
// controller does not rock or shake along one line: it trembles in quick,
// small circles, the circles growing as the motor spins up and shrinking as it
// dies away, until it lies still. Not bell's swing, phone's rattle about its
// middle or smartphone's side-to-side buzz. A translate only, so no stroke
// changes weight.
//
// Timing: four turns of the weight in 0.6 s under a sin² swell, sampled into
// evenly spaced keys with linear legs. The swell starts and ends at zero with
// zero slope, so the controller eases into stillness on the static frame and a
// loop rumbles again with no seam.
const TURNS = 4;
const RADIUS = 0.6;
const KEYS = 49;
const LINEAR: CubicBezier = [0, 0, 1, 1];
const round = (v: number) => Math.round(v * 1000) / 1000 || 0;
const times = Array.from({ length: KEYS }, (_, i) => i / (KEYS - 1));
const swell = (t: number) => Math.sin(Math.PI * t) ** 2;
const x = times.map((t) => round(RADIUS * swell(t) * Math.sin(2 * Math.PI * TURNS * t)));
const y = times.map((t) => round(-RADIUS * swell(t) * Math.cos(2 * Math.PI * TURNS * t)));

const motion: IconMotionFile = {
  parts: {
    gamepad: { pivot: [12, 12] },
  },
  steps: [
    [
      {
        part: "gamepad",
        keyframes: { x, y },
        times,
        ease: times.slice(1).map(() => LINEAR),
        duration: 0.6,
      },
    ],
  ],
  // At 2 the circles reach 1.2: the body's sides (stroke included) stay 0.8
  // inside the box.
  intensity: { min: 0.5, max: 2 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
