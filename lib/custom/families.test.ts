// The family rules, checked on every icon they take: each moves the way its
// icon is used (arrows their own way, to the line and never through it),
// stays in the box, ends on the static frame, and no icon anywhere draws its
// parts on one after another.
import { describe, expect, it } from "vitest";
import { getAllIcons, getIcon } from "@/lib/catalog";
import { type Choreography, type ChoreographyTrack, RANGES } from "@/lib/config";
import { choreographyFor } from "@/lib/custom";
import { checkOf, Icon, resolveFamily } from "@/lib/custom/families";
import { HAND_MADE } from "@/lib/custom/hand-made";
import { overflow, pathSubpaths, type Point, shapePoints, shapesByPart } from "@/test/outline";

const icons = getAllIcons();
const family = icons
  .map((icon) => ({ ...icon, resolved: resolveFamily(icon.name, icon.nodes) }))
  .filter((icon) => icon.resolved && !Object.hasOwn(HAND_MADE, icon.name));

const UNIT: Record<string, Point> = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
const dot = (a: Point, b: Point) => a[0] * b[0] + a[1] * b[1];
const unit = ([x, y]: Point): Point => [x / Math.hypot(x, y), y / Math.hypot(x, y)];

/** A track's furthest pose from rest: the way the part goes. */
function peak(track: ChoreographyTrack): Point {
  const xs = track.keyframes?.x ?? [];
  const ys = track.keyframes?.y ?? [];
  let best: Point = [0, 0];
  for (let i = 0; i < Math.max(xs.length, ys.length); i += 1) {
    const p: Point = [xs[i] ?? 0, ys[i] ?? 0];
    if (Math.hypot(...p) > Math.hypot(...best)) best = p;
  }
  return best;
}

/** The direction words in a name, as the test reads them (independently of the rules). */
function wordsOf(name: string): Point[] {
  const words = name.split("-");
  const first = words.findIndex((w) => w in UNIT);
  if (first < 0) return [];
  const run = [UNIT[words[first]]];
  if (words[first + 1] in UNIT) run.push(UNIT[words[first + 1]]);
  return run;
}

/** Every pose's displacement of a part, at an intensity: just the travel (x, y). */
const moved = (points: Point[], [dx, dy]: Point, k: number): Point[] => points.map(([x, y]) => [x + dx * k, y + dy * k]);

function minDistance(a: Point[], b: Point[]) {
  let best = Infinity;
  for (const [x, y] of a) for (const [u, v] of b) best = Math.min(best, Math.hypot(x - u, y - v));
  return best;
}

/** Points along a shape's stroke, half a unit apart. */
function dense(node: Parameters<typeof shapePoints>[0]): Point[] {
  const runs = node[0] === "path" ? pathSubpaths(String(node[1].d)).map((s) => s.points) : [shapePoints(node)];
  return runs.flatMap((run) =>
    run.flatMap((p, i) => {
      if (i === 0) return [p];
      const q = run[i - 1];
      const n = Math.max(1, Math.ceil(Math.hypot(p[0] - q[0], p[1] - q[1]) / 0.5));
      return Array.from({ length: n }, (_, k) => [q[0] + ((p[0] - q[0]) * (k + 1)) / n, q[1] + ((p[1] - q[1]) * (k + 1)) / n] as Point);
    }),
  );
}

const DIRECTIONAL = /^(arrow-|arrows-|chevron-|chevrons-|move$|move-|log-in$|log-out$)|-to-line$|-from-line$/;

describe("no icon is drawn on part by part", () => {
  it("draws only check marks, and only one stroke at a time unless each is a mark of its own", () => {
    for (const { name, nodes } of icons) {
      const choreography = choreographyFor(name, nodes);
      const byPart = shapesByPart(choreography, nodes.length);
      for (const track of choreography.steps.flat()) {
        if (!track.draw) continue;
        const shapes = byPart[track.part];
        // One stroke being made (a check, a bolt, a trace), or several marks each written whole (check-check).
        if (shapes.length > 1) {
          const read = new Icon(name, nodes);
          for (const i of shapes) expect(checkOf(read.shapes[i]), `${name} draws shape ${i}`).toBeDefined();
        }
        for (const i of shapes) {
          const [tag, attrs] = nodes[i];
          if (tag === "path") expect(pathSubpaths(String(attrs.d)), `${name} shape ${i} is one stroke`).toHaveLength(1);
        }
      }
    }
  }, 30_000);
});

describe("every arrow moves its own way", () => {
  const directional = icons.filter((icon) => DIRECTIONAL.test(icon.name) && !icon.name.endsWith("-off"));

  it("covers every to-line, from-line, arrow, chevron, move and log-in/log-out icon with a rule", () => {
    expect(directional.length).toBeGreaterThan(80);
    for (const { name, nodes } of directional) {
      // Hand-made (arrow-right, arrow-up), or a family's: never a fallback.
      expect(Object.hasOwn(HAND_MADE, name) || !!resolveFamily(name, nodes), name).toBe(true);
    }
  });

  it.each(directional.map((icon) => icon.name))("%s", (name) => {
    const { nodes } = getIcon(name)!;
    const choreography = choreographyFor(name, nodes);
    const byPart = shapesByPart(choreography, nodes.length);
    const moving = choreography.steps.flat().filter((t) => t.keyframes?.x || t.keyframes?.y);
    expect(moving.length, "something travels").toBeGreaterThan(0);
    const words = wordsOf(name);
    const iconCentre: Point = [12, 12];

    for (const track of moving) {
      const way = unit(peak(track));
      const points = byPart[track.part].flatMap((i) => shapePoints(nodes[i]));
      const centre: Point = [
        points.reduce((a, p) => a + p[0], 0) / points.length,
        points.reduce((a, p) => a + p[1], 0) / points.length,
      ];
      if (name === "log-in" || name === "log-out") {
        expect(dot(way, [1, 0]), "through the door, rightwards").toBeGreaterThan(0.99);
      } else if (/-(to|from)-axis-/.test(name)) {
        // Towards the axis through the middle, or away from it.
        const across = name.endsWith("horizontal") ? 1 : 0;
        const toAxis = -(centre[across] - 12);
        expect(Math.sign(way[across]), "along the axis's normal").toBe(Math.sign(name.includes("-to-") ? toAxis : -toAxis));
      } else if (name === "chevron-first" || name === "chevron-last") {
        expect(dot(way, name === "chevron-first" ? [-1, 0] : [1, 0])).toBeGreaterThan(0.99);
      } else if (words.length === 1 || (words.length === 2 && dot(words[0], words[1]) === 0)) {
        // One direction, or a diagonal: every moving part goes that way.
        const want = unit(words.length === 1 ? words[0] : [words[0][0] + words[1][0], words[0][1] + words[1][1]]);
        expect(dot(way, want), `${track.part} goes ${want}`).toBeGreaterThan(0.99);
      } else if (words.length === 2) {
        // Two opposed (left-right, up-down): each part goes one of them, and both are used.
        expect(words.some((w) => dot(way, w) > 0.99), `${track.part} goes one of the name's ways`).toBe(true);
      } else {
        // No direction word (move, move-3d): each head moves out, away from the middle.
        expect(dot(way, unit([centre[0] - iconCentre[0], centre[1] - iconCentre[1]])), `${track.part} moves out`).toBeGreaterThan(0.3);
      }
    }
    if (words.length === 2 && dot(words[0], words[1]) < 0) {
      const ways = moving.map((t) => unit(peak(t)));
      for (const w of words) expect(ways.some((way) => dot(way, w) > 0.99), "both ways are used").toBe(true);
    }
  });

  const lined = directional.filter((icon) => /-(to|from)-line$|^chevron-(first|last)$/.test(icon.name));

  it.each(lined.map((icon) => icon.name))("%s: the line holds, and the arrow never passes through it", (name) => {
    const { nodes } = getIcon(name)!;
    const choreography = choreographyFor(name, nodes);
    const byPart = shapesByPart(choreography, nodes.length);
    const words = wordsOf(name);
    const dir = name === "chevron-first" ? UNIT.left : name === "chevron-last" ? UNIT.right : words[0];
    // The line: a straight stroke across the arrow's way, furthest along it (to) or behind it (from).
    const lines = nodes
      .map((node, i) => ({ i, points: shapePoints(node) }))
      .filter(({ points }) => points.length === 2 && Math.abs(dot(unit([points[1][0] - points[0][0], points[1][1] - points[0][1]]), dir)) < 0.01);
    const along = (points: Point[]) => dot(points[0], dir);
    lines.sort((a, b) => along(b.points) - along(a.points));
    const line = name.includes("-from-") ? lines.at(-1)! : lines[0];
    expect(line).toBeDefined();
    const movingParts = choreography.steps.flat().map((t) => t.part);
    for (const part of movingParts) expect(byPart[part]).not.toContain(line.i);
    if (name.includes("-from-")) return;
    // At the highest intensity the arrow's cap stops short of the line's stroke.
    for (const track of choreography.steps.flat()) {
      const actor = byPart[track.part].flatMap((i) => dense(nodes[i]));
      const reach = moved(actor, peak(track), choreography.maxIntensity);
      expect(minDistance(reach, dense(nodes[line.i]))).toBeGreaterThanOrEqual(2 - 0.02);
      // And it does get close: it reaches for the line.
      expect(minDistance(reach, dense(nodes[line.i]))).toBeLessThan(2.6);
    }
  });
});

/** How far a part's outline is from itself turned one step of its symmetry (0: identical). */
function asymmetry(points: Point[], [px, py]: [number, number], symmetry: number) {
  const a = (2 * Math.PI) / symmetry;
  let worst = 0;
  for (const [x, y] of points) {
    const [dx, dy] = [x - px, y - py];
    const [qx, qy] = [px + dx * Math.cos(a) - dy * Math.sin(a), py + dx * Math.sin(a) + dy * Math.cos(a)];
    worst = Math.max(worst, Math.min(...points.map(([u, v]) => Math.hypot(u - qx, v - qy))));
  }
  return worst;
}

describe.each(family.map((icon) => [icon.name, icon.resolved!.family.id] as const))("%s (%s)", (name) => {
  const { nodes } = getIcon(name)!;
  const choreography: Choreography = resolveFamily(name, nodes)!.choreography;
  const tracks = choreography.steps.flat();
  const byPart = shapesByPart(choreography, nodes.length);

  it("moves real shapes, each in one part, and ends every track on the static frame", () => {
    const named = Object.values(choreography.parts).flatMap((p) => p.shapes ?? []);
    expect(new Set(named).size).toBe(named.length);
    for (const i of named) expect(i).toBeLessThan(nodes.length);
    for (const track of tracks) {
      expect(byPart[track.part].length).toBeGreaterThan(0);
      const all = Object.entries(track.keyframes ?? {});
      for (const [key, values] of all) {
        expect(values!.length).toBe(all[0][1]!.length);
        if (key === "turn") {
          const steps = values!.at(-1)! * (choreography.parts[track.part].symmetry ?? 1);
          expect(values![0]).toBe(0);
          expect(Math.abs(steps - Math.round(steps))).toBeLessThan(1e-9);
          continue;
        }
        const rest = key.startsWith("scale") ? 1 : 0;
        expect(values![0]).toBe(rest);
        expect(values!.at(-1)).toBe(rest);
      }
    }
  });

  it("is a short hover animation: about 400 to 900 ms", () => {
    const end = (t: ChoreographyTrack) =>
      (t.delay ?? 0) + t.duration + (t.draw ? (t.stagger ?? 0) * (byPart[t.part].length - 1) : 0);
    const length = choreography.steps.reduce((total, step) => total + Math.max(...step.map(end)), 0);
    expect(length).toBeGreaterThanOrEqual(0.4);
    expect(length).toBeLessThanOrEqual(0.9);
  });

  it("stays inside the 24×24 box at every intensity up to its maxIntensity", () => {
    const rest = Math.max(0, ...nodes.flatMap(shapePoints).map(([x, y]) => Math.max(1 - x, x - 23, 1 - y, y - 23)));
    expect(choreography.maxIntensity).toBeGreaterThanOrEqual(1);
    expect(choreography.maxIntensity).toBeLessThanOrEqual(2);
    for (const k of [RANGES.intensity.min, 1, choreography.maxIntensity]) {
      expect(overflow(choreography, nodes, k)).toBeLessThanOrEqual(rest + 1e-9);
    }
    for (const track of tracks) {
      for (const [key, values] of Object.entries(track.keyframes ?? {})) {
        if (!key.startsWith("scale")) continue;
        for (const value of values!) expect(1 + (value - 1) * choreography.maxIntensity).toBeGreaterThan(0);
      }
    }
  });

  const symmetric = Object.entries(choreography.parts).filter(([, part]) => part.symmetry);
  if (symmetric.length) {
    it("turns by a step it looks the same after (its symmetry), so a loop never jumps", () => {
      for (const [part, { pivot = [12, 12] as [number, number], symmetry }] of symmetric) {
        const points = byPart[part].flatMap((i) => shapePoints(nodes[i]));
        expect(asymmetry(points, pivot, symmetry!)).toBeLessThan(0.15);
      }
    });
  }
});
