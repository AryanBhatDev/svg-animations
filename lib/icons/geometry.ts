// Where an icon's strokes run: every shape sampled into points, so the art's
// padding can be checked (./source.ts) and the tests can follow a part through
// every pose of its motion (test/outline.ts).
import type { ArtNode } from "@/lib/engine";
export type Point = [number, number];

const STEPS = 16;

function bezierPoint(points: Point[], t: number): Point {
  // De Casteljau, any degree.
  let level = points;
  while (level.length > 1) {
    level = level.slice(1).map((p, i) => [
      level[i][0] + (p[0] - level[i][0]) * t,
      level[i][1] + (p[1] - level[i][1]) * t,
    ]);
  }
  return level[0];
}

/** Samples an SVG elliptical arc (endpoint parametrisation, SVG 1.1 F.6.5). */
function arcPoints(
  [x1, y1]: Point,
  rxIn: number,
  ryIn: number,
  phiDeg: number,
  large: number,
  sweep: number,
  [x2, y2]: Point,
): Point[] {
  let rx = Math.abs(rxIn);
  let ry = Math.abs(ryIn);
  if (!rx || !ry) return [[x2, y2]];
  const phi = (phiDeg * Math.PI) / 180;
  const cos = Math.cos(phi);
  const sin = Math.sin(phi);
  const dx = (x1 - x2) / 2;
  const dy = (y1 - y2) / 2;
  const x1p = cos * dx + sin * dy;
  const y1p = -sin * dx + cos * dy;
  const lambda = (x1p * x1p) / (rx * rx) + (y1p * y1p) / (ry * ry);
  if (lambda > 1) {
    rx *= Math.sqrt(lambda);
    ry *= Math.sqrt(lambda);
  }
  const num = rx * rx * ry * ry - rx * rx * y1p * y1p - ry * ry * x1p * x1p;
  const den = rx * rx * y1p * y1p + ry * ry * x1p * x1p;
  const coef = (large === sweep ? -1 : 1) * Math.sqrt(Math.max(0, num / den));
  const cxp = (coef * rx * y1p) / ry;
  const cyp = (-coef * ry * x1p) / rx;
  const cx = cos * cxp - sin * cyp + (x1 + x2) / 2;
  const cy = sin * cxp + cos * cyp + (y1 + y2) / 2;
  const angle = (ux: number, uy: number, vx: number, vy: number) => Math.atan2(ux * vy - uy * vx, ux * vx + uy * vy);
  const theta = angle(1, 0, (x1p - cxp) / rx, (y1p - cyp) / ry);
  let delta = angle((x1p - cxp) / rx, (y1p - cyp) / ry, (-x1p - cxp) / rx, (-y1p - cyp) / ry);
  if (!sweep && delta > 0) delta -= 2 * Math.PI;
  if (sweep && delta < 0) delta += 2 * Math.PI;
  const steps = 32;
  return Array.from({ length: steps + 1 }, (_, i) => {
    const a = theta + (delta * i) / steps;
    return [cx + rx * Math.cos(a) * cos - ry * Math.sin(a) * sin, cy + rx * Math.cos(a) * sin + ry * Math.sin(a) * cos];
  });
}

/** One subpath of path data: its points, and whether it is straight lines only (then its points are its vertices). */
export type Subpath = { points: Point[]; straight: boolean };

/** Points along path data: every command, curves and arcs sampled. */
export function pathPoints(d: string): Point[] {
  return pathSubpaths(d).flatMap((subpath) => subpath.points);
}

/** Path data split at each move: every subpath's points, curves and arcs sampled. */
export function pathSubpaths(d: string): Subpath[] {
  const tokens = d.match(/[a-zA-Z]|[-+]?(?:\d*\.\d+|\d+\.?)(?:[eE][-+]?\d+)?/g) ?? [];
  let i = 0;
  let command = "";
  let current: Point = [0, 0];
  let start: Point = [0, 0];
  let control: Point | undefined;
  const subpaths: Subpath[] = [];
  let sub: Subpath = { points: [], straight: true };
  const push = (point: Point) => {
    if (!subpaths.includes(sub)) subpaths.push(sub);
    sub.points.push(point);
  };
  const isCommand = (t: string) => /^[a-zA-Z]$/.test(t);
  const num = () => Number(tokens[i++]);
  // Arc flags may be written without separators ("0012" is 0, 0, 12).
  const flag = () => {
    const token = tokens[i];
    if (token.length > 1) {
      tokens[i] = token.slice(1);
      return Number(token[0]);
    }
    i += 1;
    return Number(token);
  };
  while (i < tokens.length) {
    if (isCommand(tokens[i])) command = tokens[i++];
    const rel = command === command.toLowerCase();
    const at = (x: number, y: number): Point => (rel ? [current[0] + x, current[1] + y] : [x, y]);
    switch (command.toUpperCase()) {
      case "M": {
        current = start = at(num(), num());
        sub = { points: [], straight: true };
        push(current);
        control = undefined;
        command = rel ? "l" : "L";
        break;
      }
      case "L": {
        current = at(num(), num());
        push(current);
        control = undefined;
        break;
      }
      case "H": {
        const x = num();
        current = [rel ? current[0] + x : x, current[1]];
        push(current);
        control = undefined;
        break;
      }
      case "V": {
        const y = num();
        current = [current[0], rel ? current[1] + y : y];
        push(current);
        control = undefined;
        break;
      }
      case "C":
      case "S":
      case "Q":
      case "T": {
        const upper = command.toUpperCase();
        const reflected: Point = control ? [2 * current[0] - control[0], 2 * current[1] - control[1]] : current;
        let controls: Point[];
        if (upper === "C") controls = [at(num(), num()), at(num(), num())];
        else if (upper === "S") controls = [reflected, at(num(), num())];
        else if (upper === "Q") controls = [at(num(), num())];
        else controls = [reflected];
        const end = at(num(), num());
        const curve = [current, ...controls, end];
        for (let s = 1; s <= STEPS; s += 1) push(bezierPoint(curve, s / STEPS));
        sub.straight = false;
        control = controls.at(-1);
        current = end;
        break;
      }
      case "A": {
        const [rx, ry, phi] = [num(), num(), num()];
        const [large, sweep] = [flag(), flag()];
        const end = at(num(), num());
        arcPoints(current, rx, ry, phi, large, sweep, end).forEach(push);
        sub.straight = false;
        current = end;
        control = undefined;
        break;
      }
      case "Z": {
        current = start;
        push(current);
        control = undefined;
        break;
      }
      default:
        throw new Error(`Unsupported path command ${command} in ${d}`);
    }
  }
  return subpaths;
}

// 96 samples: a multiple of 2, 3, 4, 6, 8 and 12, so a circle turned one
// step of any symmetry an icon has lands on its own samples.
function ellipsePoints(cx: number, cy: number, rx: number, ry: number): Point[] {
  return Array.from({ length: 97 }, (_, i) => {
    const a = (i / 96) * 2 * Math.PI;
    return [cx + rx * Math.cos(a), cy + ry * Math.sin(a)];
  });
}

/** Points a shape's stroke runs through. */
export function shapePoints([tag, attrs]: ArtNode): Point[] {
  const n = (key: string) => Number(attrs[key] ?? 0);
  switch (tag) {
    case "path":
      return pathPoints(String(attrs.d));
    case "circle":
      return ellipsePoints(n("cx"), n("cy"), n("r"), n("r"));
    case "ellipse":
      return ellipsePoints(n("cx"), n("cy"), n("rx"), n("ry"));
    case "line":
      return [
        [n("x1"), n("y1")],
        [n("x2"), n("y2")],
      ];
    case "rect": {
      // The corners' rounding only pulls the outline inwards.
      const [x, y, w, h] = [n("x"), n("y"), n("width"), n("height")];
      return [
        [x, y],
        [x + w, y],
        [x + w, y + h],
        [x, y + h],
      ];
    }
    case "polyline":
    case "polygon":
      return (String(attrs.points).match(/[-+]?(?:\d*\.\d+|\d+\.?)/g) ?? [])
        .map(Number)
        .reduce<Point[]>((acc, v, i) => (i % 2 ? (acc.at(-1)!.push(v), acc) : [...acc, [v] as unknown as Point]), []);
    default:
      throw new Error(`Unsupported shape ${tag}`);
  }
}

