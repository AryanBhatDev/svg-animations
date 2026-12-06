import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// hourglass: it is turned over and the sand runs down again. The glass (both
// caps and both bulbs, one part) and three grains of sand lying in its
// bottom bulb are the actors. The glass turns half a revolution clockwise
// about its waist ([12, 12]); it is two-fold symmetric, so the half turn
// lands on the static glass exactly. The grains ride inside it, so once it is
// over they lie in the top bulb; then they run down one at a time, the
// middle one first, funnelling onto the axis, through the neck (hidden under
// its stroke as they pass) and out onto their spots on the bottom.
//
// A grain is a round dot, so riding the turn is only a change of place: its
// x/y keys are its spot turned by each of the turn's keys (nine equal 20°
// legs). Each leg's ease is the matching piece of the turn's one in-out
// curve, on the same times, so the glass turns exactly as one in-out and the
// grains stay in step with it under any easing (between keys a grain cuts
// the arc's chord, at most .11 towards the waist). Translates and a turn, so
// no stroke changes weight.
//
// Timing: the turn is driven by a hand (an in-out, 0.38 s); each grain
// gathers speed down the funnel (an ease-in), passes the neck and lands with
// an ease-out, 0.1 s after the one before, ending on the static frame at
// 0.9 s, so a loop turns it over again with no seam. A turn never scales, so
// there is no Intensity dial.
const DRIVEN: CubicBezier = [0.65, 0, 0.35, 1];
const FUNNEL: CubicBezier = [0.45, 0, 0.9, 0.7];
const NECK: CubicBezier = [0.3, 0.3, 0.7, 0.7];
const LAND: CubicBezier = [0.2, 0.6, 0.35, 1];
const STILL: CubicBezier = [0, 0, 1, 1];

const TOTAL = 0.9;
const TURN = 0.38;
const LEGS = 9;
const WAIST: [number, number] = [12, 12];
/** Each grain's spot, in the order they run down (the middle one first). */
const GRAINS: [string, [number, number]][] = [
  ["sand-2", [12, 19]],
  ["sand-1", [10, 19]],
  ["sand-3", [14, 19]],
];
/** Where a grain enters the funnel's neck and leaves it. */
const NECK_IN: [number, number] = [12, 8.25];
const NECK_OUT: [number, number] = [12, 15.75];
const RUN = { start: 0.4, gap: 0.1, legs: [0.1, 0.07, 0.11] };

type Point = [number, number];
const round = (v: number) => Math.round(v * 10000) / 10000 || 0;
const lerp = (a: Point, b: Point, t: number): Point => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const coord = (p: number[], u: number) => {
  const v = 1 - u;
  return v * v * v * p[0] + 3 * v * v * u * p[1] + 3 * v * u * u * p[2] + u * u * u * p[3];
};
/** The curve's parameter where its progress (y) reaches `y`. */
const solve = (e: CubicBezier, y: number) => {
  let [a, b] = [0, 1];
  for (let i = 0; i < 60; i++) {
    const m = (a + b) / 2;
    if (coord([0, e[1], e[3], 1], m) < y) a = m;
    else b = m;
  }
  return (a + b) / 2;
};
/** De Casteljau split of a cubic at parameter u. */
const split = ([p0, p1, p2, p3]: Point[], u: number): [Point[], Point[]] => {
  const [a, b, c] = [lerp(p0, p1, u), lerp(p1, p2, u), lerp(p2, p3, u)];
  const [d, e] = [lerp(a, b, u), lerp(b, c, u)];
  const f = lerp(d, e, u);
  return [
    [p0, a, d, f],
    [f, e, c, p3],
  ];
};
/** The piece of an easing curve between parameters ua and ub, as its own easing, and where it ends in time. */
const piece = (e: CubicBezier, ua: number, ub: number) => {
  const left = split([[0, 0], [e[0], e[1]], [e[2], e[3]], [1, 1]], ub)[0];
  const curve = ua === 0 ? left : split(left, ua / ub)[1];
  const [a, , , b] = curve;
  const n = curve.map(([x, y]) => [(x - a[0]) / (b[0] - a[0]), (y - a[1]) / (b[1] - a[1])]);
  return { ease: [n[1][0], n[1][1], n[2][0], n[2][1]].map(round) as CubicBezier, end: b[0] };
};

// The turn: nine legs of equal angle, timed and eased by DRIVEN.
const cuts = Array.from({ length: LEGS + 1 }, (_, k) => (k === 0 ? 0 : k === LEGS ? 1 : solve(DRIVEN, k / LEGS)));
const turnLegs = cuts.slice(1).map((u, k) => piece(DRIVEN, cuts[k], u));
const turnTimes = [0, ...turnLegs.map(({ end }, k) => (k === LEGS - 1 ? 1 : round(end)))];
const turnEases = turnLegs.map(({ ease }) => ease);
const turn = turnTimes.map((_, k) => round((0.5 * k) / LEGS));

/** A point turned clockwise by `degrees` about the waist. */
const turned = ([x, y]: Point, degrees: number): Point => {
  const t = (degrees * Math.PI) / 180;
  const [dx, dy] = [x - WAIST[0], y - WAIST[1]];
  return [WAIST[0] + dx * Math.cos(t) - dy * Math.sin(t), WAIST[1] + dx * Math.sin(t) + dy * Math.cos(t)];
};

const grainTracks = GRAINS.map(([part, spot], i) => {
  const times = turnTimes.map((t) => (t * TURN) / TOTAL);
  const places = turn.map((value) => turned(spot, value * 360));
  const ease = [...turnEases];
  // It waits in the top bulb for its turn to run down.
  let at = RUN.start + i * RUN.gap;
  times.push(at / TOTAL);
  places.push(places[places.length - 1]);
  ease.push(STILL);
  [NECK_IN, NECK_OUT, spot].forEach((place, j) => {
    at += RUN.legs[j];
    times.push(at / TOTAL);
    places.push(place);
    ease.push([FUNNEL, NECK, LAND][j]);
  });
  times.push(1);
  places.push(spot);
  ease.push(STILL);
  return {
    part,
    keyframes: { x: places.map(([x]) => round(x - spot[0])), y: places.map(([, y]) => round(y - spot[1])) },
    times: times.map(round),
    ease,
    duration: TOTAL,
  };
});

const motion: IconMotionFile = {
  parts: {
    glass: { pivot: WAIST, symmetry: 2 },
    "sand-1": { pivot: [10, 19] },
    "sand-2": { pivot: [12, 19] },
    "sand-3": { pivot: [14, 19] },
  },
  steps: [[{ part: "glass", keyframes: { turn }, times: turnTimes, ease: turnEases, duration: TURN }, ...grainTracks]],
  seamless: true,
  dials: { intensity: false, loop: true },
};

export default motion;
