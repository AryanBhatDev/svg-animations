import type { CubicBezier } from "@/lib/engine";
import { SWING_EASE } from "@/lib/engine/runtime-constants.generated";
import type { IconMotionFile } from "@/lib/icons/source";

// car: it drives over a bump. The car faces right, seen side-on; its wheels
// and its body are the actors, the road is implied under the wheels. The
// front wheel is kicked up 1.25 by the bump and drops back, then the rear
// wheel rides over the same bump; the body rides on both wheels, so it
// pitches nose up as the front lifts, tail up as the rear lifts, and when
// both are down it sinks a quarter unit on its springs and settles level.
// The body's height is the mean of the two axles' and its pitch is the slope
// between them (the axles are 10 apart), so each wheel stays in its arch on
// every key. Translates and a small turn, so no stroke changes weight.
//
// Told from truck (it rolls forward, the body squats and dips as it brakes,
// and it rolls back): the car stays where it is while the road passes under
// it, and its wheels move, one after the other.
//
// Timing: each wheel is kicked up by the bump (a steep ease-out) and drops
// back (an in-out); the spring sink is a sine swing, and the last leg eases
// onto the static frame, so a loop drives over the bump again with no seam.
const KICK: CubicBezier = [0.2, 0.8, 0.35, 1];
const DROP: CubicBezier = [0.5, 0, 0.6, 1];
const times = [0, 0.18, 0.34, 0.5, 0.66, 0.82, 1];
const ease = [KICK, DROP, KICK, DROP, SWING_EASE, SWING_EASE];
const front = [0, -1.25, 0.1, 0, 0, 0, 0];
const rear = [0, 0, 0, -1.25, 0.1, 0, 0];
const sink = [0, 0, 0, 0, 0, 0.25, 0];
const AXLES = 10;

const round = (v: number) => Math.round(v * 1000) / 1000 || 0;
const y = front.map((f, i) => round((f + rear[i]) / 2 + sink[i]));
const rotate = front.map((f, i) => round((Math.atan((f - rear[i]) / AXLES) * 180) / Math.PI));

const motion: IconMotionFile = {
  parts: {
    body: { pivot: [12, 16.75] },
    "wheel-rear": { pivot: [7, 16.75] },
    "wheel-front": { pivot: [17, 16.75] },
  },
  steps: [
    [
      { part: "wheel-front", keyframes: { y: front }, times, ease, duration: 0.85 },
      { part: "wheel-rear", keyframes: { y: rear }, times, ease, duration: 0.85 },
      { part: "body", keyframes: { y, rotate }, times, ease, duration: 0.85 },
    ],
  ],
  // At 1.6 the lifted wheel rises 2 and the roof's corners stay 5 inside the
  // top edge.
  intensity: { min: 0.5, max: 1.6 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
