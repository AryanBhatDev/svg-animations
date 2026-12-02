import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// workflow: work moves to the next step. Two step boxes joined by a
// connector (down from the first box, round a corner of radius 2, across to
// the second) are the stage and hold still. A token (a solid dot of radius
// 1.5, one stroked circle of r 0.75) is the actor: it sits on the connector
// just under the first box, travels along the connector, round the corner,
// to just short of the second box, holds a beat there, and glides back the
// same way to its spot. The dot covers the line under it, so it reads as a
// bead running on the wire. A translate only, so no stroke changes weight.
//
// Following a bent path means x and y can't share simple keys, so the path
// is computed here and sampled into even keys with linear legs (kanban's
// technique); the travel itself is a smoothstep in-out, so each leg leaves
// from rest and arrives at rest, and the last one lands on the static frame.
//
// No intensity: the distance is the connector's, from one step to the next.
const LINEAR: CubicBezier = [0, 0, 1, 1];
const SAMPLES = 12;
const RADIUS = 2;
const DOWN = 4; // the connector's first straight run (y 10.75 to 14.75)
const ACROSS = 4; // its last straight run (x 9.25 to 13.25)
const LENGTH = DOWN + (Math.PI * RADIUS) / 2 + ACROSS;
const START = 2.75; // the token's rest, along the connector (7.25, 13.5)
const END = LENGTH - START; // the same clearance short of the second box

// The connector's point at distance s from the first box.
const at = (s: number): [number, number] => {
  if (s <= DOWN) return [7.25, 10.75 + s];
  const arc = DOWN + (Math.PI * RADIUS) / 2;
  if (s <= arc) {
    const angle = Math.PI - (s - DOWN) / RADIUS;
    return [9.25 + RADIUS * Math.cos(angle), 14.75 + RADIUS * Math.sin(angle)];
  }
  return [9.25 + (s - arc), 16.75];
};

const inOut = (t: number) => t * t * (3 - 2 * t);
const round = (v: number) => Math.round(v * 1000) / 1000 || 0;

const TRAVEL = 0.42; // share of the cycle each leg takes
const HOLD = 0.16; // share held at the second box

const [restX, restY] = at(START);
const x: number[] = [];
const y: number[] = [];
const times: number[] = [];
const leg = (from: number, to: number, start: number) => {
  for (let i = 0; i <= SAMPLES; i++) {
    if (i === 0 && times[times.length - 1] === start) continue;
    const [px, py] = at(from + (to - from) * inOut(i / SAMPLES));
    x.push(round(px - restX));
    y.push(round(py - restY));
    times.push(round(start + (TRAVEL * i) / SAMPLES));
  }
};
leg(START, END, 0);
leg(END, START, TRAVEL + HOLD);

const motion: IconMotionFile = {
  parts: {
    token: { pivot: [7.25, 13.5] },
  },
  steps: [
    [
      {
        part: "token",
        keyframes: { x, y },
        times,
        ease: LINEAR,
        duration: 0.9,
      },
    ],
  ],
  seamless: true,
  dials: { intensity: false, loop: true },
};

export default motion;
