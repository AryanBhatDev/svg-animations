// Family rules: one designed motion reused across every icon whose name
// matches, with the actor, the stage, the pivot and the direction resolved
// per icon from its own geometry. Each rule was designed on a model icon
// with the svg-icon-motion process (one verb, the actor moves, the stage
// holds, a physical pivot, eased home onto the static frame); the catalog
// (./custom-catalog.json, "rules") says in one line what moves, about which
// pivot, and why.
//
// A rule reads the icon's shapes (./geometry.ts), finds its actor (the arrow,
// the shackle, the hands, the check mark...) and stage (the line, the frame,
// the tray, the face), and sizes the motion to the room it has: an arrow
// travelling to a line stops just short of it, a nudge never leaves the box.
// If a rule cannot find what it needs in an icon, it passes, and the next
// rule (or the whole-icon fallback) takes the icon.
//
// Client-safe and cheap: an icon is resolved once, when it is first shown.
import type { Choreography, ChoreographyPart, ChoreographyTrack } from "@/lib/config";
import type { CubicBezier, IconNode } from "@/lib/engine";
import { pathSubpaths, type Point, posesOf, shapePoints, shapesByPart, type Subpath } from "./geometry";
import { EASE } from "./hand-made";

const { OUT, SNAP, IN_OUT, SWING } = EASE;
/** An ease-in into impact: a fall, or an arrow speeding into a line. */
const FALL: CubicBezier = [0.55, 0, 1, 0.45];
const LINEAR: CubicBezier = [0, 0, 1, 1];

// ---------------------------------------------------------------------------
// Reading an icon
// ---------------------------------------------------------------------------

type Box = { minX: number; minY: number; maxX: number; maxY: number };

/** One of the icon's shapes, read for its geometry. */
export type Shape = {
  index: number;
  tag: string;
  attrs: Record<string, string | number>;
  /** The outline's points (a straight subpath's are its vertices). */
  points: Point[];
  subpaths: Subpath[];
  /** Points no more than half a unit apart along the stroke, for distances. */
  dense: Point[];
  box: Box;
  closed: boolean;
};

const near = (a: Point, b: Point, within = 0.05) => Math.hypot(a[0] - b[0], a[1] - b[1]) <= within;
const sub = (a: Point, b: Point): Point => [a[0] - b[0], a[1] - b[1]];
const len = (a: Point) => Math.hypot(a[0], a[1]);
const unit = (a: Point): Point => {
  const l = len(a) || 1;
  return [a[0] / l, a[1] / l];
};
const dot = (a: Point, b: Point) => a[0] * b[0] + a[1] * b[1];
const round = (v: number) => Math.round(v * 1000) / 1000 || 0;

function boxOf(points: Point[]): Box {
  const box = { minX: Infinity, minY: Infinity, maxX: -Infinity, maxY: -Infinity };
  for (const [x, y] of points) {
    box.minX = Math.min(box.minX, x);
    box.minY = Math.min(box.minY, y);
    box.maxX = Math.max(box.maxX, x);
    box.maxY = Math.max(box.maxY, y);
  }
  return box;
}
const centreOf = (box: Box): Point => [(box.minX + box.maxX) / 2, (box.minY + box.maxY) / 2];
const areaOf = (box: Box) => (box.maxX - box.minX) * (box.maxY - box.minY);

/** A run of points, filled in so no two are more than `step` apart. */
function densify(points: Point[], step = 0.5): Point[] {
  const out: Point[] = points.length ? [points[0]] : [];
  for (let i = 1; i < points.length; i += 1) {
    const [a, b] = [points[i - 1], points[i]];
    const n = Math.max(1, Math.ceil(len(sub(b, a)) / step));
    for (let k = 1; k <= n; k += 1) out.push([a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]);
  }
  return out;
}

/** A straight subpath's corners, repeated points dropped. */
function vertices(subpath: Subpath): Point[] {
  return subpath.points.filter((p, i, all) => i === 0 || !near(p, all[i - 1]));
}

function readShape([tag, attrs]: IconNode[number], index: number): Shape {
  const points = shapePoints([tag, attrs]);
  let subpaths: Subpath[];
  if (tag === "path") subpaths = pathSubpaths(String(attrs.d));
  else if (tag === "line" || tag === "polyline" || tag === "polygon" || tag === "rect") {
    const loop = tag === "polygon" || tag === "rect";
    subpaths = [{ points: loop ? [...points, points[0]] : points, straight: tag !== "rect" }];
  } else subpaths = [{ points, straight: false }];
  const dense = subpaths.flatMap((s) => densify(s.points));
  const closed =
    tag === "circle" ||
    tag === "ellipse" ||
    tag === "rect" ||
    tag === "polygon" ||
    (tag === "path" && (/z\s*$/i.test(String(attrs.d)) || (points.length > 3 && near(points[0], points.at(-1)!, 0.2))));
  return { index, tag, attrs, points, subpaths, dense, box: boxOf(points), closed };
}

/** The straight segment a shape is, if it is one: one subpath of two vertices. */
function segmentOf(shape: Shape): [Point, Point] | undefined {
  if (shape.subpaths.length !== 1 || !shape.subpaths[0].straight) return undefined;
  const v = vertices(shape.subpaths[0]);
  return v.length === 2 ? [v[0], v[1]] : undefined;
}

/** A dot: a tiny circle, or a zero-length stroke drawn as a round cap. */
function isDot(shape: Shape) {
  const r = Number(shape.attrs.r ?? 99);
  return (shape.tag === "circle" && r <= 1.5) || (shape.box.maxX - shape.box.minX <= 0.1 && shape.box.maxY - shape.box.minY <= 0.1);
}

/** An arrowhead: its tip, the way it points, and the shapes its two wings are drawn in. */
export type Head = { tip: Point; dir: Point; shapes: Shape[] };

/**
 * The arrowheads among some shapes: two straight wings of about equal
 * length meeting at the tip at about a right angle, each wing's other end
 * free (where its stroke starts or stops). The wings may be one stroke (a
 * chevron) or two (a wing drawn with the shaft).
 */
export function headsOf(shapes: Shape[]): Head[] {
  type Wing = { s: Shape; a: Point; b: Point; bFree: boolean };
  const wings: Wing[] = [];
  for (const s of shapes) {
    for (const p of s.subpaths) {
      if (!p.straight) continue;
      const v = vertices(p);
      for (let i = 1; i < v.length; i += 1) {
        // Each segment, both ways round: `a` the tip end, `b` the wing's other end.
        wings.push({ s, a: v[i - 1], b: v[i], bFree: i === v.length - 1 });
        wings.push({ s, a: v[i], b: v[i - 1], bFree: i === 1 });
      }
    }
  }
  const heads: Head[] = [];
  for (let i = 0; i < wings.length; i += 1) {
    for (let j = i + 1; j < wings.length; j += 1) {
      const [p, q] = [wings[i], wings[j]];
      if (!p.bFree || !q.bFree || !near(p.a, q.a) || near(p.b, q.b)) continue;
      const [u, w] = [sub(p.b, p.a), sub(q.b, q.a)];
      const [lu, lw] = [len(u), len(w)];
      if (lu < 1.2 || lw < 1.2 || lu > 10.5 || lw > 10.5 || lu / lw > 1.45 || lw / lu > 1.45) continue;
      if (Math.abs(dot(u, w) / (lu * lw)) > 0.5) continue;
      const dir = unit(sub(p.a, [(p.b[0] + q.b[0]) / 2, (p.b[1] + q.b[1]) / 2]));
      if (heads.some((h) => near(h.tip, p.a) && dot(h.dir, dir) > 0.99)) continue;
      heads.push({ tip: p.a, dir, shapes: [...new Set([p.s, q.s])] });
    }
  }
  return heads;
}

/**
 * A check mark: one straight subpath of a short leg and a long one (about
 * 1:2) at a right angle. Which end a hand starts from: the short leg's.
 */
export function checkOf(shape: Shape): { from: "start" | "end" } | undefined {
  if (shape.subpaths.length !== 1 || !shape.subpaths[0].straight) return undefined;
  const v = vertices(shape.subpaths[0]);
  if (v.length !== 3) return undefined;
  const [a, b] = [sub(v[0], v[1]), sub(v[2], v[1])];
  const [la, lb] = [len(a), len(b)];
  const ratio = Math.max(la, lb) / Math.min(la, lb);
  if (ratio < 1.6 || ratio > 3.6 || Math.abs(dot(a, b) / (la * lb)) > 0.35) return undefined;
  // The long leg rises to the right of the corner.
  const long = la > lb ? v[0] : v[2];
  if (long[1] > v[1][1] || long[0] < v[1][0]) return undefined;
  return { from: la < lb ? "start" : "end" };
}

function minDistance(a: Point[], b: Point[], [dx, dy]: Point = [0, 0]): number {
  let best = Infinity;
  for (const [x, y] of a) {
    for (const [u, v] of b) {
      const d = (x + dx - u) ** 2 + (y + dy - v) ** 2;
      if (d < best) best = d;
    }
  }
  return Math.sqrt(best);
}

const touches = (a: Shape, b: Shape, within = 0.75) =>
  a.box.minX - within <= b.box.maxX &&
  b.box.minX - within <= a.box.maxX &&
  a.box.minY - within <= b.box.maxY &&
  b.box.minY - within <= a.box.maxY &&
  minDistance(a.dense, b.dense) <= within;

/** Shapes grouped into connected pieces (shapes whose strokes meet). */
function components(shapes: Shape[]): Shape[][] {
  const groups: Shape[][] = [];
  for (const shape of shapes) {
    const joined = groups.filter((g) => g.some((other) => touches(shape, other)));
    const merged = [shape, ...joined.flat()];
    for (const g of joined) groups.splice(groups.indexOf(g), 1);
    groups.push(merged);
  }
  return groups.map((g) => g.sort((a, b) => a.index - b.index));
}

/** The icon, read: its name, its shapes, and what the rules ask of them. */
export class Icon {
  readonly shapes: Shape[];
  readonly box: Box;
  constructor(
    readonly name: string,
    readonly nodes: IconNode,
  ) {
    this.shapes = nodes.map(readShape);
    this.box = boxOf(this.shapes.flatMap((s) => s.points));
  }
  /** The shapes not in `these`. */
  others(these: Shape[]) {
    return this.shapes.filter((s) => !these.includes(s));
  }
  /** The largest shape by its box: an icon's frame, body or object. */
  largest(among = this.shapes) {
    return [...among].sort((a, b) => areaOf(b.box) - areaOf(a.box))[0];
  }
}

// ---------------------------------------------------------------------------
// Names
// ---------------------------------------------------------------------------

const UNIT: Record<string, Point> = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };

/**
 * The direction words that lead an icon's name after its noun: one
 * (`arrow-up`), two at right angles (`arrow-up-right`, a diagonal) or two
 * opposed (`arrow-up-down`: "both", returned as undefined with `both`).
 */
export function nameDirection(name: string): { dir?: Point; both?: boolean } {
  const words = name.split("-");
  const first = words.findIndex((w) => w in UNIT);
  if (first < 0) return {};
  const run = [words[first]];
  if (words[first + 1] in UNIT) run.push(words[first + 1]);
  const [a, b] = run.map((w) => UNIT[w]);
  if (!b) return { dir: a };
  if (dot(a, b) < -0.5) return { both: true };
  return { dir: unit([a[0] + b[0], a[1] + b[1]]) };
}

// ---------------------------------------------------------------------------
// Designs
// ---------------------------------------------------------------------------

/** A rule's answer for one icon, before the box sets its maxIntensity. */
type Design = {
  parts: Record<string, ChoreographyPart>;
  steps: ChoreographyTrack[][];
  /** The most intensity may grow before an actor reaches its stage. */
  cap?: number;
};

/** The shape indexes of some shapes. */
const ids = (shapes: Shape[]) => shapes.map((s) => s.index);
const pivotOf = (shapes: Shape[]): [number, number] => {
  const [x, y] = centreOf(boxOf(shapes.flatMap((s) => s.points)));
  return [round(x), round(y)];
};

/**
 * How far some shapes can travel one way before a round cap leaves the box
 * or touches the stage's stroke (a stroke's width apart, or no closer than
 * they already are). Searched to a hundredth of a unit, up to `max`.
 */
function room(actor: Shape[], stage: Shape[], dir: Point, max = 6): number {
  const points = actor.flatMap((s) => s.dense);
  const fixed = stage.flatMap((s) => s.dense);
  const box = boxOf(points);
  const [lo, hi] = [Math.min(1, box.minX, box.minY), Math.max(23, box.maxX, box.maxY)];
  const clearance = fixed.length ? Math.min(2, minDistance(points, fixed)) - 0.01 : 0;
  const fits = (t: number) => {
    const [dx, dy] = [dir[0] * t, dir[1] * t];
    if (box.minX + dx < lo - 1e-9 || box.maxX + dx > hi + 1e-9 || box.minY + dy < lo - 1e-9 || box.maxY + dy > hi + 1e-9) {
      return false;
    }
    return !fixed.length || minDistance(points, fixed, [dx, dy]) >= clearance;
  };
  let [a, b] = [0, max];
  if (fits(b)) return b;
  for (let i = 0; i < 12; i += 1) {
    const m = (a + b) / 2;
    if (fits(m)) a = m;
    else b = m;
  }
  return Math.floor(a * 100) / 100;
}

/** Keyframes along a direction: x and y, each value a distance along it. */
type Keyframes = Exclude<ChoreographyTrack["keyframes"], undefined>;

function along(dir: Point, values: number[]): Keyframes {
  const keyframes: Record<string, number[]> = {};
  if (Math.abs(dir[0]) > 1e-6) keyframes.x = values.map((v) => round(v * dir[0]));
  if (Math.abs(dir[1]) > 1e-6) keyframes.y = values.map((v) => round(v * dir[1]));
  return keyframes as Keyframes;
}

/** A moving group of shapes and the way it goes. */
/** `alone`: a head moving off its shaft (move, move-horizontal); it must never draw back into the shaft. */
type Mover = { shapes: Shape[]; dir: Point; alone?: boolean };

type Travel = "nudge" | "dart" | "reach" | "leave" | "drop" | "lift";

/**
 * Moves each group its own way, all by one distance sized to the tightest
 * group's room.
 * - nudge: draws back a little, darts forward, settles (an arrow's way).
 * - dart: forward and home, a short impulse (a chevron, an arrow through a frame).
 * - reach: speeds into the stage and stops just short of it, eases home.
 * - leave: leaves the stage with an impulse and swings home.
 * - drop: lifts a little, falls onto the stage, settles (download).
 * - lift: dips a little, lifts away, settles (upload).
 */
function travel(icon: Icon, movers: Mover[], kind: Travel, want: number, options: { stagger?: number } = {}): Design | undefined {
  if (!movers.length) return undefined;
  const moving = movers.flatMap((m) => m.shapes);
  const stage = icon.others(moving);
  const back = kind === "nudge" || kind === "drop" || kind === "lift" ? 0.5 : 0;
  let reach = Infinity;
  let fore = Infinity;
  for (const { shapes, dir } of movers) {
    fore = Math.min(fore, room(shapes, stage, dir));
    if (back) reach = Math.min(reach, room(shapes, stage, [-dir[0], -dir[1]]) / back);
  }
  const amount = kind === "reach" ? Math.min(fore - 0.2, want) : Math.min(want, fore, reach);
  if (!(amount >= 0.6)) return undefined;
  const shape: Record<Travel, { values: number[]; times?: number[]; ease: CubicBezier[]; duration: number }> = {
    nudge: { values: [0, -back, 1, 0], times: [0, 0.25, 0.55, 1], ease: [SWING, SNAP, SWING], duration: 0.6 },
    drop: { values: [0, -back, 1, 0], times: [0, 0.25, 0.55, 1], ease: [SWING, FALL, OUT], duration: 0.65 },
    lift: { values: [0, -back, 1, 0], times: [0, 0.25, 0.55, 1], ease: [SWING, SNAP, SWING], duration: 0.6 },
    dart: { values: [0, 1, 0], times: [0, 0.4, 1], ease: [SNAP, SWING], duration: 0.5 },
    reach: { values: [0, 1, 0], times: [0, 0.45, 1], ease: [FALL, OUT], duration: 0.6 },
    leave: { values: [0, 1, 0], times: [0, 0.4, 1], ease: [SNAP, SWING], duration: 0.6 },
  };
  const { values, times, ease, duration } = shape[kind];
  // The leading group goes first, the others a beat behind it.
  const order = [...movers].sort(
    (a, b) => dot(pivotOf(b.shapes), b.dir) - dot(pivotOf(a.shapes), a.dir),
  );
  const parts: Record<string, ChoreographyPart> = {};
  const tracks: ChoreographyTrack[] = [];
  order.forEach(({ shapes, dir }, i) => {
    const name = movers.length === 1 ? "actor" : `actor${i + 1}`;
    parts[name] = { shapes: ids(shapes), pivot: pivotOf(shapes) };
    tracks.push({
      part: name,
      keyframes: along(dir, values.map((v) => v * amount)),
      ...(times && { times }),
      ease,
      duration,
      ...(options.stagger && i > 0 && { delay: round(options.stagger * i) }),
    });
  });
  // An actor that reaches its stage stops short of it at every intensity up to the cap.
  return { parts, steps: [tracks], cap: kind === "reach" ? fore / amount : undefined };
}

/** One part, the given shapes, about a pivot. */
function single(shapes: Shape[], pivot: Point, track: Omit<ChoreographyTrack, "part">, extra: Partial<ChoreographyPart> = {}): Design {
  return {
    parts: { actor: { shapes: ids(shapes), pivot: [round(pivot[0]), round(pivot[1])], ...extra } },
    steps: [[{ part: "actor", ...track } as ChoreographyTrack]],
  };
}

// ---------------------------------------------------------------------------
// Finding actors
// ---------------------------------------------------------------------------

/**
 * The pieces that point somewhere, each with the way it points. A piece
 * with one head (or heads that agree) moves as one; where heads point
 * different ways (move, expand), each head moves alone and the shaft holds.
 * `dir` overrides the heads for a piece that points the name's way.
 */
function pointers(shapes: Shape[], dir?: Point): Mover[] {
  const movers: Mover[] = [];
  for (const piece of components(shapes)) {
    const heads = headsOf(piece);
    if (!heads.length) continue;
    const first = heads[0].dir;
    if (heads.every((h) => dot(h.dir, first) > 0.95)) {
      movers.push({ shapes: piece, dir: dir && dot(dir, first) > 0.6 ? dir : first });
    } else {
      // Each head alone; a head's wing drawn with the shaft takes the shaft along, so it only moves if its own.
      for (const head of heads) {
        if (head.shapes.some((s) => heads.some((other) => other !== head && other.shapes.includes(s)))) continue;
        movers.push({ shapes: head.shapes, dir: head.dir, alone: true });
      }
    }
  }
  return movers;
}

/** The frame an icon's glyph sits in: a circle or square around it (the largest shape), if it has one. */
function frameOf(icon: Icon): Shape | undefined {
  const frame = icon.largest();
  const box = frame.box;
  return box.maxX - box.minX >= 15 && box.maxY - box.minY >= 15 ? frame : undefined;
}

/** A straight line across the way an arrow points, furthest along it (`last`) or furthest back. */
function crossLine(shapes: Shape[], dir: Point, end: "last" | "first"): Shape | undefined {
  const lines = shapes.filter((s) => {
    const seg = segmentOf(s);
    return seg && len(sub(seg[1], seg[0])) >= 4 && Math.abs(dot(unit(sub(seg[1], seg[0])), dir)) < 0.1;
  });
  const at = (s: Shape) => dot(centreOf(s.box), dir);
  lines.sort((a, b) => (end === "last" ? at(b) - at(a) : at(a) - at(b)));
  return lines[0];
}

/** An axis: the straight strokes (dashed or whole) on the icon's middle line, across or down. */
function axisOf(icon: Icon, across: boolean): Shape[] {
  return icon.shapes.filter((s) => {
    const seg = segmentOf(s);
    if (!seg) return false;
    return across ? seg.every(([, y]) => Math.abs(y - 12) < 0.01) : seg.every(([x]) => Math.abs(x - 12) < 0.01);
  });
}

/** A part's shapes, sized and placed for a glyph: plus or x (two crossing strokes), or a minus. */
function crossOf(icon: Icon, kind: "plus" | "x"): Shape[] | undefined {
  const strokes = icon.shapes.flatMap((s) =>
    s.subpaths.length <= 2 && s.subpaths.every((p) => p.straight && vertices(p).length === 2)
      ? s.subpaths.map((p) => ({ s, seg: vertices(p) as [Point, Point] }))
      : [],
  );
  const diagonal = kind === "x";
  const fits = ({ seg }: { seg: [Point, Point] }) => {
    const d = unit(sub(seg[1], seg[0]));
    const l = len(sub(seg[1], seg[0]));
    return l >= 3 && l <= 18 && (diagonal ? Math.abs(Math.abs(d[0]) - Math.abs(d[1])) < 0.05 : Math.abs(d[0] * d[1]) < 0.01);
  };
  const candidates = strokes.filter(fits);
  const mid = ({ seg }: { seg: [Point, Point] }): Point => [(seg[0][0] + seg[1][0]) / 2, (seg[0][1] + seg[1][1]) / 2];
  const pairs: Shape[][] = [];
  for (let i = 0; i < candidates.length; i += 1) {
    for (let j = i + 1; j < candidates.length; j += 1) {
      const [a, b] = [candidates[i], candidates[j]];
      const [da, db] = [unit(sub(a.seg[1], a.seg[0])), unit(sub(b.seg[1], b.seg[0]))];
      const sameLength = Math.abs(len(sub(a.seg[1], a.seg[0])) - len(sub(b.seg[1], b.seg[0]))) < 0.3;
      if (near(mid(a), mid(b), 0.3) && Math.abs(dot(da, db)) < 0.05 && sameLength) {
        pairs.push([...new Set([a.s, b.s])]);
      }
    }
  }
  // Every stroke of those shapes must be the cross (a shape that is also something else is not).
  const whole = pairs.filter((pair) => pair.every((s) => s.subpaths.length === (pair.length === 1 ? 2 : 1)));
  return whole.sort((a, b) => areaOf(boxOf(b.flatMap((s) => s.points))) - areaOf(boxOf(a.flatMap((s) => s.points))))[0];
}

/** A badge's minus: the one short level stroke away from the icon's other strokes' middle. */
function minusOf(icon: Icon): Shape | undefined {
  const bars = icon.shapes.filter((s) => {
    const seg = segmentOf(s);
    if (!seg) return false;
    const l = len(sub(seg[1], seg[0]));
    return Math.abs(seg[0][1] - seg[1][1]) < 0.01 && l >= 4 && l <= 8.5;
  });
  if (bars.length !== 1) return undefined;
  return bars[0];
}

// ---------------------------------------------------------------------------
// The rules
// ---------------------------------------------------------------------------

export type Family = {
  /** The rule's id: its row in the catalog's "rules". */
  id: string;
  /** Name globs (`*` matches anything). */
  match: string[];
  resolve: (icon: Icon) => Design | undefined;
};

/** The arrow's own way, for the few names without a direction word. */
const HEADINGS: Record<string, Point> = {
  "external-link": unit([1, -1]),
  "log-in": [1, 0],
  "log-out": [1, 0],
  import: [0, 1],
  share: [0, -1],
  upload: [0, -1],
  sunrise: [0, -1],
  sunset: [0, 1],
  send: unit([1, -1]),
  "send-horizontal": [1, 0],
  rocket: unit([1, -1]),
  reply: [-1, 0],
  "reply-all": [-1, 0],
  forward: [1, 0],
  "chevron-first": [-1, 0],
  "chevron-last": [1, 0],
};

/** The icon's heading: the name's direction word(s), or its entry in HEADINGS. */
export function headingOf(name: string): Point | undefined {
  if (HEADINGS[name]) return HEADINGS[name];
  if (name.startsWith("corner-")) return UNIT[name.split("-").at(-1)!];
  return nameDirection(name).dir;
}

/** Travels to (or from) a line, a dot, or an axis: the line holds, the arrow goes. */
function lineRule(kind: "reach" | "leave") {
  return (icon: Icon): Design | undefined => {
    const name = icon.name;
    const axis = /-axis-/.test(name);
    if (axis) {
      const across = name.endsWith("horizontal");
      const line = axisOf(icon, across);
      if (!line.length) return undefined;
      const movers = components(icon.others(line)).map((piece) => {
        const [x, y] = centreOf(boxOf(piece.flatMap((s) => s.points)));
        const away: Point = across ? [0, Math.sign(y - 12)] : [Math.sign(x - 12), 0];
        return { shapes: piece, dir: (kind === "reach" ? [-away[0], -away[1]] : away) as Point };
      });
      return travel(icon, movers, kind, kind === "reach" ? 3 : 1.75);
    }
    const dir = headingOf(name);
    if (!dir) return undefined;
    const stage = /-dot$/.test(name)
      ? icon.shapes.filter(isDot)
      : [crossLine(icon.shapes, dir, kind === "reach" ? "last" : "first")].filter((s): s is Shape => !!s);
    if (stage.length !== 1) return undefined;
    const actor = icon.others(stage);
    const pieces = components(actor);
    return travel(
      icon,
      pieces.map((shapes) => ({ shapes, dir })),
      kind,
      kind === "reach" ? 3 : 2,
      { stagger: 0.05 },
    );
  };
}

/** An arrow in a frame (a circle, a square, a door, a box): the frame holds, the arrow goes its way. */
function framedRule(kind: Travel, want: number, anyFrame = false) {
  return (icon: Icon): Design | undefined => {
    const dir = headingOf(icon.name);
    const frame = anyFrame ? icon.largest() : frameOf(icon);
    if (!dir || !frame) return undefined;
    return travel(icon, [{ shapes: icon.others([frame]), dir }], kind, want);
  };
}

/** Arrows: each piece that points moves its own way; letters, bars and dots hold. */
function arrowRule(icon: Icon): Design | undefined {
  const { dir, both } = nameDirection(icon.name);
  if (!dir && !both && !/^move/.test(icon.name)) return undefined;
  let movers = pointers(icon.shapes, dir);
  if (!movers.length && dir) {
    // A block arrow (one outline, no separate head): the largest shape is the arrow; a dash behind it holds.
    movers = [{ shapes: [icon.largest()], dir }];
  }
  // Heads pushing out off a shaft only go out (a draw-back would pull them into it).
  return travel(icon, movers, movers.some((m) => m.alone) ? "dart" : "nudge", 2);
}

/** Chevrons: each chevron nudges its own way, the front one first; a frame or dots hold. */
function chevronRule(icon: Icon): Design | undefined {
  const frame = /^(circle|square)-/.test(icon.name) ? frameOf(icon) : undefined;
  const glyph = frame ? icon.others([frame]) : icon.shapes;
  const movers = pointers(glyph);
  return travel(icon, movers, "dart", 1.75, { stagger: 0.05 });
}

/** A bent arrow (corner, reply, forward): the whole arrow nudges the way its head points. */
function cornerRule(icon: Icon): Design | undefined {
  const dir = headingOf(icon.name);
  if (!dir) return undefined;
  return travel(icon, [{ shapes: icon.shapes, dir }], "nudge", 1.75);
}

/** A least-squares circle through some points (Kåsa): the centre an arc turns about. */
function circleFit(points: Point[]): Point {
  let [sx, sy, sxx, syy, sxy, sxz, syz, sz] = [0, 0, 0, 0, 0, 0, 0, 0];
  for (const [x, y] of points) {
    const z = x * x + y * y;
    sx += x;
    sy += y;
    sxx += x * x;
    syy += y * y;
    sxy += x * y;
    sxz += x * z;
    syz += y * z;
    sz += z;
  }
  const n = points.length;
  // Solve [sxx sxy sx; sxy syy sy; sx sy n] [D E F] = -[sxz syz sz].
  const m = [
    [sxx, sxy, sx, -sxz],
    [sxy, syy, sy, -syz],
    [sx, sy, n, -sz],
  ];
  for (let c = 0; c < 3; c += 1) {
    const p = m.slice(c).reduce((best, row, i) => (Math.abs(row[c]) > Math.abs(m[best][c]) ? c + i : best), c);
    [m[c], m[p]] = [m[p], m[c]];
    for (let r = 0; r < 3; r += 1) {
      if (r === c) continue;
      const f = m[r][c] / m[c][c];
      for (let k = c; k < 4; k += 1) m[r][k] -= f * m[c][k];
    }
  }
  const [D, E] = [m[0][3] / m[0][0], m[1][3] / m[1][1]];
  return [-D / 2, -E / 2];
}

/** Undo and redo: the arrow swings back along its own arc, about the arc's centre, the way its head points. */
function undoRule(icon: Icon): Design | undefined {
  const arc = icon.shapes.find((s) => s.subpaths.some((p) => !p.straight));
  const [head] = headsOf(icon.shapes);
  if (!arc || !head) return undefined;
  const curve = arc.subpaths.filter((p) => !p.straight).flatMap((p) => p.points);
  const pivot = circleFit(curve);
  // A turn of +1° moves the tip along (-dy, dx): which sign carries it forward.
  const [dx, dy] = sub(head.tip, pivot);
  const sign = Math.sign(dot([-dy, dx], head.dir)) || 1;
  const swing = 12 * sign;
  return single(icon.shapes, pivot, {
    keyframes: { rotate: [0, round(-swing * 0.25), swing, 0] },
    times: [0, 0.25, 0.55, 1],
    ease: [SWING, SNAP, SWING],
    duration: 0.6,
  });
}

/** Maximize and minimize: each corner pushes out (or pulls in) along its diagonal; a frame in the middle holds. */
function cornersRule(outward: boolean) {
  return (icon: Icon): Design | undefined => {
    const movers: Mover[] = [];
    for (const piece of components(icon.shapes)) {
      const [x, y] = centreOf(boxOf(piece.flatMap((s) => s.points)));
      if (Math.abs(x - 12) < 2 && Math.abs(y - 12) < 2) continue;
      const out = unit([Math.sign(Math.round(x - 12)), Math.sign(Math.round(y - 12))]);
      movers.push({ shapes: piece, dir: outward ? out : [-out[0], -out[1]] });
    }
    if (movers.length < 2) return undefined;
    return travel(icon, movers, "dart", 1.5);
  };
}

/** How far some shapes reach from a point. */
const reachFrom = (shapes: Shape[], [px, py]: Point) =>
  Math.max(...shapes.flatMap((s) => s.points.map(([x, y]) => Math.hypot(x - px, y - py))));

/**
 * A turn that ends on the same frame: by the part's symmetry, or whole. It
 * shrinks a little while it turns when its corners would sweep out of the box.
 */
function turn(shapes: Shape[], pivot: Point, turns: number, options: { symmetry?: number; duration?: number } = {}): Design {
  const { symmetry, duration = 0.8 } = options;
  const reach = reachFrom(shapes, pivot) + 1;
  const room = Math.min(pivot[0], pivot[1], 24 - pivot[0], 24 - pivot[1]);
  const scale = reach > room ? Math.floor((room / reach) * 100) / 100 : 1;
  const extra = symmetry ? { symmetry } : {};
  if (scale === 1) {
    return single(shapes, pivot, { keyframes: { turn: [0, turns] }, duration, ease: IN_OUT }, extra);
  }
  const t = turns;
  return single(
    shapes,
    pivot,
    {
      keyframes: { turn: [0, round(t * 0.05), round(t * 0.95), t], scale: [1, scale, scale, 1] },
      times: [0, 0.22, 0.78, 1],
      ease: [IN_OUT, LINEAR, OUT],
      duration,
    },
    extra,
  );
}

/** Gears: the gear turns one tooth about its axle (its symmetry), the rest holds. */
function gearRule(icon: Icon): Design | undefined {
  if (icon.name === "cog") return turn(icon.shapes, [12, 12], 1 / 3, { symmetry: 3, duration: 0.7 });
  // A badge cog: eight teeth about a hub of radius 3.
  const teeth = icon.shapes.filter((s) => {
    const seg = segmentOf(s);
    return seg && Math.abs(len(sub(seg[1], seg[0])) - 1) < 0.1;
  });
  if (teeth.length < 4) return undefined;
  const mid = teeth.map((s) => centreOf(s.box));
  const guess: Point = [mid.reduce((a, p) => a + p[0], 0) / mid.length, mid.reduce((a, p) => a + p[1], 0) / mid.length];
  const cog = icon.shapes.filter((s) => s.points.every(([x, y]) => Math.hypot(x - guess[0], y - guess[1]) < 5.2));
  const centre = centreOf(boxOf(cog.flatMap((s) => s.points)));
  return turn(cog, centre, 1 / 8, { symmetry: 8, duration: 0.6 });
}

/** Loaders spin one whole turn about their centre. */
function loaderRule(icon: Icon): Design | undefined {
  return turn(icon.shapes, [12, 12], 1, { symmetry: icon.name === "loader" ? 8 : undefined, duration: 0.8 });
}

/**
 * Refresh, rotate and repeat: the arrows turn the way they point, a whole
 * turn, or half for the two-arrow ones (they look the same half-way round);
 * whatever sits inside the loop (a clock, a key, a 1) holds.
 */
function refreshRule(icon: Icon): Design | undefined {
  if (icon.name === "rotate-3d") return undefined;
  const pivot: Point = [12, 12];
  const inside = icon.shapes.filter((s) => s.points.every(([x, y]) => Math.hypot(x - 12, y - 12) < 6.5) && !isDot(s));
  const arrows = icon.others(inside);
  const two = /^(refresh|repeat)/.test(icon.name) && icon.name !== "repeat-1";
  const sign = /ccw/.test(icon.name) ? -1 : 1;
  if (icon.name === "repeat-1") {
    return turn(arrows, pivot, 0.5, { symmetry: 2, duration: 0.8 });
  }
  return two ? turn(arrows, pivot, sign * 0.5, { symmetry: 2, duration: 0.8 }) : turn(arrows, pivot, sign, { duration: 0.9 });
}

/** Clocks and timers: the hands sweep once round the axle and settle with a mechanical overshoot; the face holds. */
function clockRule(icon: Icon): Design | undefined {
  // The hands: a straight stroke from (or through) the axle, inside the face.
  const timer = icon.name.startsWith("timer");
  const hands = icon.shapes.filter((s) => {
    if (s.subpaths.length !== 1 || !s.subpaths[0].straight) return false;
    const v = vertices(s.subpaths[0]);
    if (timer) return v.length === 2 && v.some((p) => near(p, [12, 14], 0.01));
    return (v.length === 3 && Math.abs(v[0][0] - v[1][0]) < 0.01 && v[1][1] > v[0][1]) || (v.length === 2 && /^M12 6v/.test(String(s.attrs.d)));
  });
  if (hands.length !== 1) return undefined;
  const v = vertices(hands[0].subpaths[0]);
  const face = icon.shapes.find((s) => s.tag === "circle" && Number(s.attrs.r) >= 4);
  const pivot: Point = timer
    ? [12, 14]
    : v.length === 3
      ? v[1]
      : face
        ? [Number(face.attrs.cx), Number(face.attrs.cy)]
        : [12, 12];
  return single(hands, pivot, { keyframes: { turn: [0, 1.03, 1] }, times: [0, 0.8, 1], ease: [IN_OUT, SWING], duration: 0.8 });
}

/** A decaying swing of some shapes about a pivot (a bell from its crown, a tag from its hole). */
function swing(shapes: Shape[], pivot: Point, angles: number[], duration: number, scale?: number): Design {
  const keyframes: ChoreographyTrack["keyframes"] = { rotate: [0, ...angles, 0] };
  if (scale) keyframes.scale = [1, ...angles.map(() => scale), 1];
  return single(shapes, pivot, { keyframes, duration, ...(scale && { ease: SWING }) });
}

/** The lock's shackle: an arch standing on a body's top edge. Its body too. */
function shackleOf(icon: Icon): { shackle: Shape; body: Shape } | undefined {
  for (const body of icon.shapes.filter((s) => s.tag === "rect")) {
    const top = body.box.minY;
    const shackle = icon.shapes.find(
      (s) =>
        s !== body &&
        s.subpaths.some((p) => !p.straight) &&
        Math.abs(s.box.maxY - top) < 0.6 &&
        s.box.minX >= body.box.minX - 0.1 &&
        s.box.maxX <= body.box.maxX + 0.1 &&
        s.box.minY < top - 1,
    );
    if (shackle) return { shackle, body };
  }
  return undefined;
}

/** A magnifier: its lens (a circle), its handle, and whatever is inside the lens. */
function magnifierOf(icon: Icon): { glass: Shape[]; centre: Point } | undefined {
  for (const lens of icon.shapes.filter((s) => s.tag === "circle" && Number(s.attrs.r) >= 2.5)) {
    const [cx, cy, r] = [Number(lens.attrs.cx), Number(lens.attrs.cy), Number(lens.attrs.r)];
    const handle = icon.shapes.find((s) => {
      const seg = segmentOf(s);
      if (!seg) return false;
      const [a, b] = seg.map(([x, y]) => Math.hypot(x - cx, y - cy));
      return Math.min(a, b) > r - 0.5 && Math.min(a, b) < r + 2 && Math.max(a, b) > Math.min(a, b) + 1;
    });
    if (!handle) continue;
    const inside = icon.shapes.filter(
      (s) => s !== lens && s.points.every(([x, y]) => Math.hypot(x - cx, y - cy) < r),
    );
    return { glass: [lens, handle, ...inside], centre: [cx, cy] };
  }
  return undefined;
}

/** The check marks an icon writes. */
function checksOf(icon: Icon) {
  return icon.shapes.map((s) => ({ s, check: checkOf(s) })).filter((c) => c.check);
}

/** A sound or signal source: a dot, and the arcs round it. */
function wavesOf(icon: Icon): { source: Point; arcs: Shape[] } | undefined {
  const dots = icon.shapes.filter((s) => isDot(s) || (s.tag === "circle" && Number(s.attrs.r) <= 2));
  for (const dotShape of dots) {
    const source = centreOf(dotShape.box);
    const arcs = icon.shapes.filter((s) => {
      if (s === dotShape || s.subpaths.every((p) => p.straight)) return false;
      const d = s.points.map(([x, y]) => Math.hypot(x - source[0], y - source[1]));
      const mean = d.reduce((a, b) => a + b, 0) / d.length;
      return mean > 2.5 && Math.max(...d.map((v) => Math.abs(v - mean))) < 0.12 * mean + 0.3;
    });
    if (arcs.length) return { source, arcs };
  }
  return undefined;
}

/** Each wave pulses outward from the source in turn, nearest first, every wave in view throughout. */
function radiate(icon: Icon, source: Point, arcs: Shape[], amount = 1.08): Design {
  const radius = (s: Shape) => Math.hypot(...sub(centreOf(s.box), source));
  const rings: Shape[][] = [];
  for (const arc of [...arcs].sort((a, b) => radius(a) - radius(b))) {
    const ring = rings.find((r) => Math.abs(radius(r[0]) - radius(arc)) < 1);
    if (ring) ring.push(arc);
    else rings.push([arc]);
  }
  const parts: Record<string, ChoreographyPart> = {};
  const tracks: ChoreographyTrack[] = [];
  rings.forEach((ring, i) => {
    const name = `wave${i + 1}`;
    parts[name] = { shapes: ids(ring), pivot: [round(source[0]), round(source[1])] };
    tracks.push({
      part: name,
      keyframes: { scale: [1, amount, 1] },
      times: [0, 0.4, 1],
      ease: [OUT, SWING],
      duration: 0.45,
      ...(i > 0 && { delay: round(0.08 * i) }),
    });
  });
  return { parts, steps: [tracks] };
}

/** Bars (a signal, a chart's columns): each dips to its floor and springs back, in turn. */
function bars(icon: Icon, vertical: boolean): Design | undefined {
  const strokes = icon.shapes
    .map((s) => ({ s, seg: segmentOf(s) }))
    .filter(({ seg }) => seg && (vertical ? Math.abs(seg[0][0] - seg[1][0]) < 0.01 : Math.abs(seg[0][1] - seg[1][1]) < 0.01));
  if (strokes.length < 2) return undefined;
  // The floor they stand on: their shared bottom (or left) end.
  const end = (seg: [Point, Point]) => (vertical ? Math.max(seg[0][1], seg[1][1]) : Math.min(seg[0][0], seg[1][0]));
  const floor = end(strokes[0].seg!);
  const standing = strokes.filter(({ seg }) => Math.abs(end(seg!) - floor) < 0.01);
  if (standing.length < 2) return undefined;
  standing.sort((a, b) => (vertical ? a.s.box.minX - b.s.box.minX : a.s.box.minY - b.s.box.minY));
  const parts: Record<string, ChoreographyPart> = {};
  const tracks: ChoreographyTrack[] = [];
  standing.forEach(({ s }, i) => {
    const name = `bar${i + 1}`;
    const pivot: [number, number] = vertical ? [round(s.box.minX), floor] : [floor, round(s.box.minY)];
    parts[name] = { shapes: [s.index], pivot };
    tracks.push({
      part: name,
      keyframes: vertical ? { scaleY: [1, 0.7, 1] } : { scaleX: [1, 0.7, 1] },
      times: [0, 0.35, 1],
      ease: [SNAP, SWING],
      duration: 0.45,
      ...(i > 0 && { delay: round(0.07 * i) }),
    });
  });
  return { parts, steps: [tracks] };
}

/** The pop a badge makes: gathers in, swells a touch past itself, settles. Always in view. */
const POP = {
  keyframes: { scale: [1, 0.82, 1.12, 1] },
  times: [0, 0.3, 0.65, 1],
  ease: [SWING, SNAP, SWING] as CubicBezier[],
  duration: 0.5,
};

/** Plus and x: alone or framed, a quarter turn (they look the same each quarter); as a corner badge, a pop. */
function crossRule(kind: "plus" | "x") {
  return (icon: Icon): Design | undefined => {
    if (icon.name.includes("letter-")) return undefined;
    const cross = crossOf(icon, kind);
    if (!cross) return undefined;
    const centre = centreOf(boxOf(cross.flatMap((s) => s.points)));
    const centred = near(centre, [12, 12], 0.6);
    const alone = cross.length === icon.shapes.length;
    const framed = centred && frameOf(icon) && icon.shapes.length === cross.length + 1;
    if (alone || framed) {
      return single(cross, centre, { keyframes: { turn: [0, 0.25] }, duration: 0.5, ease: IN_OUT }, { symmetry: 4 });
    }
    return single(cross, centre, POP);
  };
}

const minusRule = (icon: Icon): Design | undefined => {
  const minus = minusOf(icon);
  if (!minus) return undefined;
  return single([minus], centreOf(minus.box), {
    keyframes: { scaleX: [1, 0.6, 1.08, 1] },
    times: [0, 0.3, 0.65, 1],
    ease: [SWING, SNAP, SWING],
    duration: 0.5,
  });
};

/** The pause bars: two equal upright strokes (or rects), side by side. */
function pauseBars(icon: Icon): Shape[] | undefined {
  const upright = icon.shapes.filter((s) => {
    const w = s.box.maxX - s.box.minX;
    const h = s.box.maxY - s.box.minY;
    return h >= 5 && h <= 16 && w <= 5 && (segmentOf(s) || s.tag === "rect");
  });
  if (upright.length !== 2) return undefined;
  const [a, b] = upright;
  const sameRow = Math.abs(a.box.maxY - b.box.maxY) < 0.01 && Math.abs(a.box.minY - b.box.minY) < 0.01;
  return sameRow ? upright.sort((p, q) => p.box.minX - q.box.minX) : undefined;
}

/** The play triangle: a small closed shape pointing right, not the frame. */
function playTriangle(icon: Icon): Shape | undefined {
  const frame = frameOf(icon);
  return icon.shapes.find((s) => {
    if (s === frame || !s.closed || s.tag === "rect" || s.tag === "circle") return false;
    const w = s.box.maxX - s.box.minX;
    const h = s.box.maxY - s.box.minY;
    return w >= 3 && w <= 11 && h >= 4 && h <= 12 && h >= w * 0.9;
  });
}

/** The mail flap: a V from one top corner of the envelope to the other. */
function flapOf(icon: Icon): Shape | undefined {
  return icon.shapes.find((s) => {
    if (s.closed) return false;
    const [a, b] = [s.points[0], s.points.at(-1)!];
    return Math.abs(a[1] - b[1]) < 0.5 && Math.abs(a[0] - b[0]) >= 16 && s.box.maxY > a[1] + 3;
  });
}

const whole = (icon: Icon) => icon.shapes;

/**
 * Every family, in the order a name is tried: the specific before the
 * general, and an object's own verb (a bell rings) before a badge's (a plus
 * pops). An icon takes the first rule that matches its name and can read
 * its geometry. `-off` icons are the thing stopped: no rule takes them.
 */
export const FAMILIES: readonly Family[] = [
  // Direction
  {
    id: "to-line",
    match: ["*-to-line", "chevron-first", "chevron-last", "arrow-down-to-dot", "*-to-axis-*"],
    resolve: lineRule("reach"),
  },
  { id: "from-line", match: ["*-from-line", "arrow-up-from-dot", "*-from-axis-*"], resolve: lineRule("leave") },
  {
    id: "external-link",
    match: ["external-link", "circle-arrow-*-exit", "square-arrow-*-exit", "square-arrow-*-enter"],
    resolve: framedRule("dart", 1.75),
  },
  { id: "log-in-out", match: ["log-in", "log-out"], resolve: framedRule("dart", 2, true) },
  { id: "framed-arrow", match: ["circle-arrow-*", "square-arrow-*"], resolve: framedRule("nudge", 2) },
  {
    id: "chevron",
    match: ["chevron-*", "chevrons-*", "circle-chevron-*", "circle-chevrons-*", "square-chevron-*", "square-chevrons-*", "list-chevrons-*"],
    resolve: chevronRule,
  },
  { id: "corner", match: ["corner-*", "reply", "reply-all", "forward"], resolve: cornerRule },
  { id: "undo-redo", match: ["undo", "undo-*", "redo", "redo-*"], resolve: undoRule },
  { id: "maximize", match: ["maximize", "maximize-*", "expand", "fullscreen"], resolve: cornersRule(true) },
  { id: "minimize", match: ["minimize", "minimize-*", "shrink"], resolve: cornersRule(false) },
  { id: "arrow", match: ["arrow-*", "arrows-*", "move", "move-*", "trending-up-down"], resolve: arrowRule },
  // Rotation
  { id: "gear", match: ["cog", "*-cog"], resolve: gearRule },
  { id: "loader", match: ["loader", "loader-*"], resolve: loaderRule },
  { id: "refresh", match: ["refresh-*", "rotate-*", "repeat", "repeat-*"], resolve: refreshRule },
  {
    id: "alarm-clock",
    match: ["alarm-clock-*"],
    resolve: (icon) => swing(whole(icon), [12, 13], [-4, 4, -4, 4, -3, 3, -1.5], 0.7),
  },
  { id: "clock", match: ["clock", "clock-*", "*-clock", "timer", "timer-*"], resolve: clockRule },
  {
    id: "fan",
    match: ["fan"],
    resolve: (icon) => turn(whole(icon), [12, 12], 1, { duration: 0.9 }),
  },
  // Swing and ring
  {
    id: "bell",
    match: ["bell-*"],
    resolve: (icon) =>
      icon.name === "bell-electric" ? undefined : swing(whole(icon), [12, round(icon.box.minY)], [6, -5, 3.5, -2, 1], 0.75),
  },
  {
    id: "phone",
    match: ["phone", "phone-*"],
    resolve: (icon) => {
      const handset = icon.largest();
      return swing([handset], centreOf(handset.box), [-8, 8, -6, 6, -3, 3], 0.6, 0.92);
    },
  },
  {
    id: "hand",
    match: ["hand", "hand-metal", "hand-grab"],
    resolve: (icon) => swing(whole(icon), [12, round(icon.box.maxY)], [-15, 10, -5], 0.8, 0.86),
  },
  {
    id: "tag",
    match: ["tag", "tag-*", "tags"],
    resolve: (icon) => {
      const hole = icon.shapes.find((s) => s.tag === "circle" && Number(s.attrs.r) <= 1);
      return hole ? swing(whole(icon), centreOf(hole.box), [8, -6, 3.5, -1.5], 0.7, 0.9) : undefined;
    },
  },
  {
    id: "moon",
    match: ["moon-*"],
    resolve: (icon) => swing(whole(icon), [12, 12], [-12, 7, -3], 0.9),
  },
  // Writing, finding, locking: the badge or glass acts, the object holds
  {
    id: "search",
    match: ["search-*", "*-search", "*-search-*", "zoom-in", "zoom-out"],
    resolve: (icon) => {
      const found = magnifierOf(icon);
      if (!found) return undefined;
      return single(found.glass, found.centre, {
        keyframes: { x: [0, -1, 0, 1, 0], y: [0, -0.6, -1.2, -0.6, 0] },
        ease: SWING,
        duration: 0.8,
      });
    },
  },
  {
    id: "check",
    match: ["check", "check-*", "*-check", "*-check-*", "list-checks", "list-todo"],
    resolve: (icon) => {
      const checks = checksOf(icon);
      if (!checks.length || checks.length > 2) return undefined;
      const from = checks[0].check!.from;
      if (checks.some((c) => c.check!.from !== from)) return undefined;
      return {
        parts: { mark: { shapes: checks.map((c) => c.s.index) } },
        steps: [
          [
            {
              part: "mark",
              draw: true,
              ...(from === "end" && { from: "end" as const }),
              ...(checks.length > 1 && { stagger: 0.15 }),
              duration: 0.45,
              ease: IN_OUT,
            },
          ],
        ],
      };
    },
  },
  {
    id: "lock",
    match: ["lock", "lock-*", "*-lock"],
    resolve: (icon) => {
      const found = shackleOf(icon);
      if (!found) return undefined;
      const { shackle } = found;
      if (/open/.test(icon.name)) {
        // The open shackle stands on its left post: it swings further open about it, and back.
        const post = shackle.points.reduce((a, b) => (b[1] > a[1] ? b : a));
        return single([shackle], post, {
          keyframes: { rotate: [0, -14, 3, 0] },
          times: [0, 0.4, 0.75, 1],
          ease: [SNAP, SWING, SWING],
          duration: 0.6,
        });
      }
      return single([shackle], centreOf(shackle.box), {
        keyframes: { y: [0, -1.5, 0.25, 0] },
        times: [0, 0.35, 0.7, 1],
        ease: [OUT, FALL, OUT],
        duration: 0.6,
      });
    },
  },
  // Objects with a verb of their own
  {
    id: "heart",
    match: ["heart-*"],
    resolve: (icon) =>
      single(whole(icon), [12, 12.5], {
        keyframes: { scale: [1, 1.08, 1, 1.05, 1] },
        times: [0, 0.18, 0.4, 0.58, 1],
        ease: [OUT, SWING, OUT, SWING],
        duration: 0.75,
      }),
  },
  {
    id: "star",
    match: ["star-*", "sparkle", "sparkles"],
    resolve: (icon) => {
      const star = icon.largest();
      const accents = icon.others([star]);
      if (accents.length && /^sparkle/.test(icon.name)) {
        // The big star twinkles about its own centre; each small accent (a
        // plus, a dot) twinkles about its own centre a beat later. Turning the
        // whole icon would swing the corner accents around the star in an arc.
        // Shapes whose centres sit close together (a plus's two strokes) are one accent.
        const clusters: Shape[][] = [];
        for (const shape of accents) {
          const [cx, cy] = centreOf(shape.box);
          const group = clusters.find((g) =>
            g.some((other) => {
              const [ox, oy] = centreOf(other.box);
              return Math.hypot(cx - ox, cy - oy) < 3;
            }),
          );
          if (group) group.push(shape);
          else clusters.push([shape]);
        }
        const parts: Design["parts"] = { star: { shapes: [star.index], pivot: pivotOf([star]) } };
        clusters.forEach((group, i) => {
          parts[`accent${i}`] = { shapes: ids(group), pivot: pivotOf(group) };
        });
        return {
          parts,
          steps: [
            [
              {
                part: "star",
                keyframes: { scale: [1, 0.85, 1.06, 1], rotate: [0, -10, 8, 0] },
                times: [0, 0.3, 0.65, 1],
                ease: [SWING, SNAP, SWING],
                duration: 0.7,
              },
              ...clusters.map((_, i): ChoreographyTrack => ({
                part: `accent${i}`,
                keyframes: { scale: [1, 0.6, 1.15, 1] },
                times: [0, 0.35, 0.7, 1],
                ease: [SWING, SNAP, SWING],
                duration: 0.55,
                delay: 0.12 + i * 0.08,
              })),
            ],
          ],
        };
      }
      return single(whole(icon), centreOf(star.box), {
        keyframes: { scale: [1, 0.85, 1.05, 1], rotate: [0, -10, 8, 0] },
        times: [0, 0.3, 0.65, 1],
        ease: [SWING, SNAP, SWING],
        duration: 0.7,
      });
    },
  },
  {
    id: "sun",
    match: ["sun-dim", "sun-medium"],
    resolve: (icon) => {
      const core = icon.shapes.find((s) => s.tag === "circle");
      if (!core) return undefined;
      return {
        parts: {
          core: { shapes: [core.index], pivot: [12, 12] },
          rays: { shapes: ids(icon.others([core])), pivot: [12, 12] },
        },
        steps: [
          [
            { part: "core", keyframes: { scale: [1, 1.12, 1] }, duration: 0.45, ease: [OUT, SWING] },
            { part: "rays", keyframes: { scale: [1, 0.86, 1.07, 1], rotate: [0, -6, 10, 0] }, times: [0, 0.3, 0.65, 1], duration: 0.7, delay: 0.08 },
          ],
        ],
      };
    },
  },
  {
    id: "bookmark",
    match: ["bookmark-*"],
    resolve: (icon) =>
      single(whole(icon), [12, round(icon.box.minY)], {
        keyframes: { scaleY: [1, 1.08, 0.96, 1] },
        times: [0, 0.35, 0.7, 1],
        ease: [OUT, SWING, SWING],
        duration: 0.6,
      }),
  },
  {
    id: "copy",
    match: ["copy", "copy-*"],
    resolve: (icon) => {
      const front = icon.shapes.find((s) => s.tag === "rect");
      if (!front) return undefined;
      const on = icon.shapes.filter(
        (s) => s === front || (s.box.minX > front.box.minX && s.box.maxX < front.box.maxX && s.box.minY > front.box.minY && s.box.maxY < front.box.maxY),
      );
      return single(on, centreOf(front.box), {
        keyframes: { x: [0, -3, 0.4, 0], y: [0, -3, 0.4, 0] },
        times: [0, 0.4, 0.7, 1],
        ease: [IN_OUT, OUT, SWING],
        duration: 0.7,
      });
    },
  },
  {
    id: "layers",
    match: ["layers", "layers-*"],
    resolve: (icon) => {
      const top = [...icon.shapes].sort((a, b) => a.box.minY - b.box.minY)[0];
      if (!top.closed) return undefined;
      return single([top], centreOf(top.box), {
        keyframes: { y: [0, -1.2, 0.2, 0] },
        times: [0, 0.4, 0.75, 1],
        ease: [SNAP, FALL, OUT],
        duration: 0.6,
      });
    },
  },
  {
    id: "trash",
    match: ["trash", "trash-*"],
    resolve: (icon) => {
      const lid = icon.shapes.filter((s) => s.box.maxY <= 6.01);
      if (lid.length < 2) return undefined;
      return single(lid, [12, 4], {
        keyframes: { y: [0, -0.9, 0.2, 0] },
        times: [0, 0.35, 0.7, 1],
        ease: [OUT, FALL, OUT],
        duration: 0.6,
      });
    },
  },
  {
    id: "cart",
    match: ["shopping-cart", "shopping-cart-*"],
    resolve: (icon) => travel(icon, [{ shapes: icon.shapes, dir: [1, 0] }], "dart", 1.5),
  },
  // Badges: the plus, the x or the minus acts; the object holds
  { id: "plus", match: ["plus", "*-plus", "*-plus-*"], resolve: crossRule("plus") },
  { id: "x", match: ["x", "*-x", "*-x-*"], resolve: crossRule("x") },
  { id: "minus", match: ["*-minus", "*-minus-*"], resolve: minusRule },
  // Arrows on objects: download, upload, and the rest
  {
    id: "arrow-badge",
    match: ["*-arrow-left", "*-arrow-right", "*-input", "*-output", "trending-up", "trending-down"],
    resolve: (icon) => badgeArrow(icon, undefined, "nudge"),
  },
  {
    id: "download",
    match: ["download-*", "*-download", "import", "*-arrow-down", "*-down", "sunset"],
    resolve: (icon) => badgeArrow(icon, [0, 1], "drop"),
  },
  {
    id: "upload",
    match: ["upload", "upload-*", "*-upload", "share", "*-arrow-up", "*-up", "sunrise"],
    resolve: (icon) => badgeArrow(icon, [0, -1], "lift"),
  },
  // More objects
  {
    id: "mail",
    match: ["mail", "mail-*", "mails"],
    resolve: (icon) => {
      const flap = flapOf(icon);
      if (!flap) return undefined;
      return single([flap], [12, round(flap.points[0][1])], {
        keyframes: { scaleY: [1, 0.55, 1.08, 1] },
        times: [0, 0.35, 0.7, 1],
        ease: [SNAP, SWING, SWING],
        duration: 0.6,
      });
    },
  },
  {
    id: "folder",
    match: ["folder", "folder-*", "folders"],
    resolve: (icon) =>
      single(whole(icon), [round(icon.box.minX), round(icon.box.maxY)], {
        keyframes: { rotate: [0, -4, 1, 0] },
        times: [0, 0.4, 0.75, 1],
        ease: [SNAP, SWING, SWING],
        duration: 0.6,
      }),
  },
  {
    id: "house",
    match: ["house", "house-*", "houses"],
    resolve: (icon) =>
      single(whole(icon), [12, round(icon.box.maxY)], {
        keyframes: { scaleY: [1, 0.92, 1.02, 1], scaleX: [1, 1.03, 0.99, 1] },
        times: [0, 0.35, 0.7, 1],
        ease: [SNAP, SWING, SWING],
        duration: 0.5,
      }),
  },
  {
    id: "play",
    match: ["*-play", "list-video"],
    resolve: (icon) => {
      const triangle = playTriangle(icon);
      if (!triangle) return undefined;
      return {
        ...single([triangle], [round(triangle.box.minX), round(centreOf(triangle.box)[1])], {
          keyframes: { x: [0, -1, 1.2, 0], scaleX: [1, 0.94, 1.03, 1] },
          times: [0, 0.3, 0.6, 1],
          ease: [SWING, SNAP, SWING],
          duration: 0.65,
        }),
        cap: room([triangle], icon.others([triangle]), [1, 0]) / 1.2,
      };
    },
  },
  {
    id: "pause",
    match: ["*-pause"],
    resolve: (icon) => {
      const found = pauseBars(icon);
      if (!found) return undefined;
      const [left, right] = found;
      const press = {
        keyframes: { scaleY: [1, 0.86, 1.02, 1] },
        times: [0, 0.35, 0.7, 1],
        ease: [SNAP, SWING, SWING] as CubicBezier[],
        duration: 0.45,
      };
      return {
        parts: {
          left: { shapes: [left.index], pivot: [round(centreOf(left.box)[0]), round(left.box.maxY)] },
          right: { shapes: [right.index], pivot: [round(centreOf(right.box)[0]), round(right.box.maxY)] },
        },
        steps: [
          [
            { part: "left", ...press },
            { part: "right", ...press, delay: 0.08 },
          ],
        ],
      };
    },
  },
  // Pulse and signal
  {
    id: "radiate",
    match: ["wifi-*", "rss", "radio", "radio-tower", "cast", "bluetooth-searching", "podcast", "smartphone-nfc"],
    resolve: (icon) => {
      const found = wavesOf(icon);
      return found && radiate(icon, found.source, found.arcs);
    },
  },
  { id: "signal", match: ["signal", "signal-*"], resolve: (icon) => bars(icon, true) },
  {
    id: "chart",
    match: ["chart-column", "chart-column-*", "chart-no-axes-column", "chart-no-axes-column-*", "chart-bar", "chart-bar-*"],
    resolve: (icon) => bars(icon, icon.name.includes("column")),
  },
  {
    id: "volume",
    match: ["volume", "volume-1"],
    resolve: (icon): Design | undefined => {
      const speaker = icon.largest();
      const waves = icon.others([speaker]);
      const pump: ChoreographyTrack = {
        part: "speaker",
        keyframes: { scale: [1, 0.92, 1.04, 1] },
        times: [0, 0.3, 0.65, 1],
        ease: [SNAP, SWING, SWING],
        duration: 0.45,
      };
      if (!waves.length) return { parts: { speaker: { shapes: [speaker.index], pivot: [6.5, 12] } }, steps: [[pump]] };
      return {
        parts: { speaker: { shapes: [speaker.index], pivot: [6.5, 12] }, waves: { shapes: ids(waves), pivot: [12, 12] } },
        steps: [[pump, { part: "waves", keyframes: { x: [0, 0.8, 0] }, times: [0, 0.4, 1], ease: [OUT, SWING], duration: 0.4, delay: 0.12 }]],
      };
    },
  },
  {
    id: "mic",
    match: ["mic", "mic-*"],
    resolve: (icon) => {
      const capsule = icon.shapes.find((s) => s.tag === "rect");
      if (!capsule) return undefined;
      return single([capsule], centreOf(capsule.box), {
        keyframes: { y: [0, 0.9, -0.2, 0] },
        times: [0, 0.35, 0.7, 1],
        ease: [SNAP, SWING, SWING],
        duration: 0.5,
      });
    },
  },
  {
    id: "message",
    match: ["message-*", "messages-*"],
    resolve: (icon) =>
      single(whole(icon), [round(icon.box.minX + 1), round(icon.box.maxY - 1)], {
        keyframes: { scale: [1, 1.05, 0.99, 1], rotate: [0, -6, 2, 0] },
        times: [0, 0.35, 0.7, 1],
        ease: [SNAP, SWING, SWING],
        duration: 0.5,
      }),
  },
  // Land, travel, write
  {
    id: "land",
    match: ["droplets", "baseball", "tennis-ball", "volleyball", "beach-ball", "golf-ball", "rugby-ball"],
    resolve: (icon) =>
      single(whole(icon), [12, round(icon.box.maxY)], {
        keyframes: { scaleY: [1, 1.04, 0.86, 1.03, 1], scaleX: [1, 0.97, 1.1, 0.98, 1] },
        times: [0, 0.25, 0.5, 0.75, 1],
        ease: [SWING, FALL, OUT, SWING],
        duration: 0.7,
      }),
  },
  {
    id: "vehicle",
    match: ["bus", "truck", "truck-electric", "van", "caravan", "tractor", "ambulance", "car-taxi-front", "car-front", "bus-front", "train-front", "tram-front"],
    resolve: (icon) => {
      const wheels = icon.shapes.filter((s) => s.tag === "circle" || (s.box.minY >= 17 && segmentOf(s) && s.box.maxX - s.box.minX < 0.5));
      const body = icon.others(wheels);
      if (/-front$/.test(icon.name)) {
        // Seen from the front: the body settles on its springs and rises back.
        return single(body, [12, round(boxOf(body.flatMap((s) => s.points)).maxY)], {
          keyframes: { scaleY: [1, 0.94, 1.02, 1] },
          times: [0, 0.35, 0.7, 1],
          ease: [SNAP, SWING, SWING],
          duration: 0.6,
        });
      }
      const rear = wheels.filter((s) => s.tag === "circle").sort((a, b) => a.box.minX - b.box.minX)[0];
      if (!rear) return undefined;
      return single(body, centreOf(rear.box), {
        keyframes: { rotate: [0, -3.5, 1.2, 0], y: [0, -0.5, 0.2, 0] },
        times: [0, 0.35, 0.7, 1],
        ease: [SNAP, SWING, SWING],
        duration: 0.7,
      });
    },
  },
  {
    id: "plane",
    match: ["plane-takeoff", "plane-landing"],
    resolve: (icon) => {
      const ground = icon.shapes.find((s) => segmentOf(s) && s.box.minY >= 21);
      if (!ground) return undefined;
      const dir: Point = icon.name.endsWith("takeoff") ? unit([1, -0.6]) : unit([1, 0.6]);
      return travel(icon, [{ shapes: icon.others([ground]), dir }], "nudge", 1.5);
    },
  },
  {
    id: "send",
    match: ["send", "send-horizontal", "rocket"],
    resolve: (icon) => travel(icon, [{ shapes: icon.shapes, dir: headingOf(icon.name)! }], "nudge", 1.3),
  },
  {
    id: "pen",
    match: ["pen", "pencil", "pen-line", "pencil-line", "square-pen"],
    resolve: (icon) => {
      const stage = icon.shapes.filter((s) => (segmentOf(s) && s.box.minY >= 20) || (icon.name === "square-pen" && s === icon.largest()));
      const pen = icon.others(stage);
      return single(pen, centreOf(boxOf(pen.flatMap((s) => s.points))), {
        keyframes: { x: [0, -0.8, 0.9, -0.4, 0], y: [0, 0.5, -0.3, 0.3, 0] },
        ease: SWING,
        duration: 0.6,
      });
    },
  },
  {
    id: "link",
    match: ["link", "link-2"],
    resolve: (icon) => {
      const halves = icon.shapes.filter((s) => !segmentOf(s));
      if (halves.length !== 2) return undefined;
      return travel(
        icon,
        halves.map((s) => ({ shapes: [s], dir: unit(sub(centreOf(s.box), [12, 12])) })),
        "dart",
        1,
      );
    },
  },
  {
    id: "menu",
    match: ["menu"],
    resolve: (icon) => {
      const lines = [...icon.shapes].sort((a, b) => a.box.minY - b.box.minY);
      return {
        parts: Object.fromEntries(lines.map((s, i) => [`line${i + 1}`, { shapes: [s.index], pivot: centreOf(s.box) }])),
        steps: [
          lines.map((_, i) => ({
            part: `line${i + 1}`,
            keyframes: { x: [0, 1.5, 0] },
            times: [0, 0.4, 1],
            ease: [SNAP, SWING],
            duration: 0.5,
            ...(i > 0 && { delay: round(0.06 * i) }),
          })),
        ],
      };
    },
  },
  {
    id: "zap",
    match: ["zap"],
    resolve: (icon) =>
      single(whole(icon), [12, 12], {
        keyframes: { x: [0, 1, -1, 0.6, -0.3, 0] },
        ease: SNAP,
        duration: 0.4,
      }),
  },
];

/** Arrows on an object (file-down, cloud-upload, calendar-arrow-left): the arrow goes its way, the object holds. */
function badgeArrow(icon: Icon, want: Point | undefined, kind: Travel): Design | undefined {
  const dir = want ?? headingOf(icon.name);
  const movers = pointers(icon.shapes).filter((m) => !dir || dot(m.dir, dir) > 0.6);
  // The arrow, not the object: a piece that holds a big closed outline is the object itself.
  const arrows = movers.filter((m) => !m.shapes.some((s) => s.closed && areaOf(s.box) > 36));
  if (arrows.length !== 1) return undefined;
  return travel(icon, arrows, kind, 2);
}

// ---------------------------------------------------------------------------
// Matching and fitting
// ---------------------------------------------------------------------------

const globs = new Map<string, RegExp>();
function globMatches(glob: string, name: string) {
  let re = globs.get(glob);
  if (!re) {
    re = new RegExp(`^${glob.split("*").map((s) => s.replace(/[.+?^${}()|[\]\\-]/g, "\\$&")).join(".*")}$`);
    globs.set(glob, re);
  }
  return re.test(name);
}

/** The rules whose globs match a name, in order. `-off` icons match none. */
export function familiesMatching(name: string): Family[] {
  if (name.endsWith("-off") || name.includes("-off-")) return [];
  return FAMILIES.filter((family) => family.match.some((glob) => globMatches(glob, name)));
}

/** The convex hull of some points (Andrew's monotone chain): the only points that can reach the box first. */
function hull(points: Point[]): Point[] {
  const sorted = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  if (sorted.length < 3) return sorted;
  const cross = (o: Point, a: Point, b: Point) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const half = (list: Point[]) => {
    const out: Point[] = [];
    for (const p of list) {
      while (out.length >= 2 && cross(out[out.length - 2], out[out.length - 1], p) <= 0) out.pop();
      out.push(p);
    }
    out.pop();
    return out;
  };
  return [...half(sorted), ...half([...sorted].reverse())];
}

/**
 * The most amplitude may grow (to 2, in 0.05 steps) before a stroke leaves
 * the box or an actor reaches its stage. The same measure as overflow() in
 * ./geometry.ts (which the tests use), on each part's hull, so it is quick.
 */
function maxIntensityOf(choreography: Choreography, nodes: IconNode, cap: number): number {
  const points = nodes.map((node) => shapePoints(node));
  const rest = Math.max(0, ...points.flat().map(([x, y]) => Math.max(1 - x, x - 23, 1 - y, y - 23)));
  const byPart = shapesByPart(choreography, nodes.length);
  const tracks = choreography.steps.flat().map((track) => ({
    track,
    pivot: choreography.parts[track.part].pivot ?? ([12, 12] as Point),
    outline: hull(byPart[track.part].flatMap((i) => points[i])),
  }));
  const over = (k: number) => {
    let worst = -Infinity;
    for (const { track, pivot, outline } of tracks) {
      const [px, py] = pivot;
      for (const pose of posesOf(track, k)) {
        const half = Math.max(Math.abs(pose.scaleX), Math.abs(pose.scaleY));
        const angle = (pose.rotate * Math.PI) / 180;
        const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
        for (const [x, y] of outline) {
          const [dx, dy] = [x - px, y - py];
          const qx = px + pose.x + pose.scaleX * (dx * cos - dy * sin);
          const qy = py + pose.y + pose.scaleY * (dx * sin + dy * cos);
          worst = Math.max(worst, half - qx, qx + half - 24, half - qy, qy + half - 24);
        }
      }
    }
    return worst;
  };
  const fits = (k: number) => k <= cap + 1e-9 && over(k) <= rest + 1e-9;
  // The motion grows with intensity, so the fit is a threshold: search the 0.05 steps for it.
  let [lo, hi] = [0, 40];
  if (fits(2)) return 2;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (fits(mid / 20)) lo = mid;
    else hi = mid;
  }
  return lo / 20;
}

/** Scales a choreography's amplitudes (not its turns) by `k`. */
function scaled(steps: ChoreographyTrack[][], k: number): ChoreographyTrack[][] {
  return steps.map((step) =>
    step.map((track) => {
      if (!track.keyframes || track.keyframes.turn) return track;
      const keyframes = Object.fromEntries(
        Object.entries(track.keyframes).map(([key, values]) => {
          const rest = key.startsWith("scale") ? 1 : 0;
          return [key, (values as number[]).map((v) => round(rest + (v - rest) * k))];
        }),
      );
      return { ...track, keyframes } as ChoreographyTrack;
    }),
  );
}

/**
 * The design, sized to the box: its maxIntensity is the most it can grow
 * (to 2) before a stroke leaves the box or the actor reaches its stage. A
 * design too big for the box at intensity 1 is scaled down to fit; one that
 * would have to shrink below half its size says nothing, and is dropped.
 */
function fit(design: Design, nodes: IconNode): Choreography | undefined {
  // Every part moves something, and no shape is in two parts.
  const named = Object.values(design.parts).flatMap((part) => part.shapes ?? []);
  if (Object.values(design.parts).some((part) => part.shapes && !part.shapes.length)) return undefined;
  if (new Set(named).size !== named.length) return undefined;
  const cap = design.cap ?? Infinity;
  let choreography: Choreography = { parts: design.parts, steps: design.steps, maxIntensity: 2 };
  let max = maxIntensityOf(choreography, nodes, cap);
  if (max < 1) {
    if (max < 0.5) return undefined;
    choreography = { ...choreography, steps: scaled(choreography.steps, max) };
    max = maxIntensityOf(choreography, nodes, cap / max);
    if (max < 1) return undefined;
  }
  return { ...choreography, maxIntensity: max };
}

export type Resolved = { family: Family; choreography: Choreography };

const cache = new Map<string, Resolved | null>();

/** The family rule an icon earns and its choreography: the first matching rule that can read it. */
export function resolveFamily(name: string, nodes: IconNode): Resolved | undefined {
  if (cache.has(name)) return cache.get(name) ?? undefined;
  let result: Resolved | null = null;
  const matching = familiesMatching(name);
  if (matching.length) {
    const icon = new Icon(name, nodes);
    for (const family of matching) {
      const design = family.resolve(icon);
      const choreography = design && fit(design, nodes);
      if (choreography) {
        result = { family, choreography };
        break;
      }
    }
  }
  cache.set(name, result);
  return result ?? undefined;
}
