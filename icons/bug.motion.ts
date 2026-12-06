import type { IconMotionFile } from "@/lib/icons/source";

// bug: it scurries. The bug faces up; its body (with head and feelers) and
// its six legs are the actors, and there is no stage. It scurries forward a
// short way (1.25 up) and stops, then backs to its spot. The legs wiggle the
// whole time it moves, in a tripod gait: the front and back legs of each side
// swing one way while the middle legs swing the other, each about the point
// where it meets the body (up to 14°), so the legs always stay attached.
// The wiggle is as strong as the bug is fast and dies away as it stops, so
// the legs are still when the bug is. Translates and turns, so no stroke
// changes weight.
//
// Timing: the dash forward is an in-out (off the mark and braking to the
// stop) with three leg strokes; a short pause; the walk back is an in-out
// with two smaller strokes. Sampled into evenly spaced keys with linear legs
// (the curves themselves ease in and out of rest), so the bug arrives on the
// static frame and a loop scurries again with no seam.
const N = 40;
const times = Array.from({ length: N + 1 }, (_, i) => i / N);
const ease: [number, number, number, number] = [0, 0, 1, 1];
const round = (v: number) => Math.round(v * 100) / 100 || 0;
const smooth = (u: number) => u * u * (3 - 2 * u);
const DASH = 0.45;
const BACK = 0.6;
// Where the bug is, and how its legs are swung, at time t.
const travel = (t: number) =>
  t <= DASH ? -1.25 * smooth(t / DASH) : t <= BACK ? -1.25 : -1.25 * (1 - smooth((t - BACK) / (1 - BACK)));
const swing = (t: number) => {
  if (t <= DASH) return 14 * Math.sin(Math.PI * (t / DASH)) * Math.sin(6 * Math.PI * (t / DASH));
  if (t <= BACK) return 0;
  const u = (t - BACK) / (1 - BACK);
  return 9 * Math.sin(Math.PI * u) * Math.sin(4 * Math.PI * u);
};
const y = times.map((t) => round(travel(t)));
const ahead = times.map((t) => round(swing(t)));
const behind = ahead.map((v) => round(-v));
const duration = 0.9;
const leg = (rotate: number[]) => ({ keyframes: { y, rotate }, times, ease, duration });

const motion: IconMotionFile = {
  parts: {
    body: { pivot: [12, 14] },
    "leg-l1": { pivot: [6.75, 11.5] },
    "leg-l2": { pivot: [6.75, 14.75] },
    "leg-l3": { pivot: [7.5, 17.75] },
    "leg-r1": { pivot: [17.25, 11.5] },
    "leg-r2": { pivot: [17.25, 14.75] },
    "leg-r3": { pivot: [16.5, 17.75] },
  },
  steps: [
    [
      { part: "body", keyframes: { y }, times, ease, duration },
      // A turn clockwise swings a left leg forward and a right leg back, so
      // the front and back legs of both sides share one angle and the middle
      // legs take the other: two tripods, alternating.
      { part: "leg-l1", ...leg(ahead) },
      { part: "leg-l2", ...leg(behind) },
      { part: "leg-l3", ...leg(ahead) },
      { part: "leg-r1", ...leg(ahead) },
      { part: "leg-r2", ...leg(behind) },
      { part: "leg-r3", ...leg(ahead) },
    ],
  ],
  // At 1.75 the feelers' tips (stroke included) are a unit inside the box's
  // top at the end of the dash.
  intensity: { min: 0.5, max: 1.75 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
