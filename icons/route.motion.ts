import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// route: the trip is travelled. The dot (the start, a solid dot at the
// path's first end) is the actor; the winding path and the destination ring
// are the stage and hold still. The dot rides the path the whole way: along
// the bottom, round the right bend, back along the middle, round the left
// bend and along the top into the ring, where it sits in the ring's middle a
// beat (arrived), then rides the same way back to the start. It only
// travels, so no stroke changes weight.
//
// Told from git-pull-request (an arrow nudges along a straight line toward a
// node) and the arrows (they push the way they point and back): the dot
// follows a winding path end to end, bends included.
//
// The track is computed: the path is two straight runs and two half-turns
// of radius 3.5 joined end to end (54 long, with the run into the ring); a
// smoothstep of each leg gives the distance travelled, so the dot pulls away
// gently, runs and slows into the ring (and into the start on the way back),
// and that distance is turned into a point on the path. 40 keys a leg, linear
// between them, keep the bends round. Never scaled by intensity: the dot
// must stay on its path.
const LINEAR: CubicBezier = [0, 0, 1, 1];
const START: [number, number] = [6, 19];
const R = 3.5;
const HALF = Math.PI * R;

// The path, as runs of [length, point at distance d along the run].
const runs: [number, (d: number) => [number, number]][] = [
  [11, (d) => [6 + d, 19]],
  [HALF, (d) => [17 + R * Math.cos(Math.PI / 2 - d / R), 15.5 + R * Math.sin(Math.PI / 2 - d / R)]],
  [10, (d) => [17 - d, 12]],
  [HALF, (d) => [7 + R * Math.cos(Math.PI / 2 + d / R), 8.5 + R * Math.sin(Math.PI / 2 + d / R)]],
  [11, (d) => [7 + d, 5]],
];
const LENGTH = runs.reduce((sum, [length]) => sum + length, 0);
const at = (distance: number): [number, number] => {
  let d = distance;
  for (const [length, point] of runs) {
    if (d <= length) return point(d);
    d -= length;
  }
  return runs[runs.length - 1][1](runs[runs.length - 1][0]);
};

const N = 40;
const OUT: [number, number] = [0, 0.44];
const BACK: [number, number] = [0.54, 1];
const round = (v: number) => Math.round(v * 1000) / 1000 || 0;
const smooth = (s: number) => s * s * (3 - 2 * s);
const leg = ([from, to]: [number, number], forward: boolean) =>
  Array.from({ length: N + 1 }, (_, i) => {
    const s = smooth(i / N);
    return { t: round(from + ((to - from) * i) / N), d: (forward ? s : 1 - s) * LENGTH };
  });
const keys = [...leg(OUT, true), ...leg(BACK, false)];
const times = keys.map((k) => k.t);
const x = keys.map((k) => round(at(k.d)[0] - START[0]));
const y = keys.map((k) => round(at(k.d)[1] - START[1]));

const motion: IconMotionFile = {
  parts: {
    dot: { pivot: START },
  },
  steps: [[{ part: "dot", keyframes: { x, y }, times, ease: times.slice(1).map(() => LINEAR), duration: 0.9 }]],
  seamless: true,
  dials: { intensity: false, loop: true },
};

export default motion;
