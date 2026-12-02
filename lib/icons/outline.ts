// An icon's outline in motion: each part's strokes followed through every
// pose its motion passes through, the way Motion transforms an SVG group
// (translate · scale · rotate about the part's pivot). The source check
// (./source.ts) uses it to keep a moving part inside the 24×24 box at its
// highest intensity; the tests follow parts through it.
import type { ArtNode, CubicBezier, IconMotion, MotionTrack } from "@/lib/engine";
import { SWING_EASE } from "@/lib/engine/runtime-constants.generated";
import { type Point, shapePoints } from "./geometry";

/** The shapes inside each part's group, by part name. */
export function shapesByPart(art: ArtNode[]): Record<string, ArtNode[]> {
  const result: Record<string, ArtNode[]> = {};
  for (const node of art) {
    const part = node[1]["data-part"];
    if (node[0] === "g" && typeof part === "string") result[part] = node[2] ?? [];
  }
  return result;
}

export type Pose = { x: number; y: number; scaleX: number; scaleY: number; rotate: number };

/** Progress values an easing passes through (its overshoot included). */
function progressOf([, y1, , y2]: CubicBezier, samples: number): number[] {
  return Array.from({ length: samples + 1 }, (_, i) => {
    const s = i / samples;
    return 3 * (1 - s) ** 2 * s * y1 + 3 * (1 - s) * s ** 2 * y2 + s ** 3;
  });
}

/**
 * Every pose a keyframe track passes through, at an intensity. With
 * `overshoot`, every leg instead runs through all progress from -overshoot
 * to 1 + overshoot: every pose any easing held to that overshoot could reach.
 */
export function posesOf(track: MotionTrack, intensity: number, samples = 48, overshoot?: number): Pose[] {
  if (!track.keyframes) return [];
  const entries = Object.entries(track.keyframes);
  const amplitude = track.keyframes.turn ? 1 : intensity;
  const legs = Math.max(...entries.map(([, v]) => v!.length)) - 1;
  const value = (key: string, leg: number, p: number) => {
    const values = track.keyframes![key as keyof typeof track.keyframes];
    if (!values) return key.startsWith("scale") ? 1 : 0;
    const a = values[Math.min(leg, values.length - 1)];
    const b = values[Math.min(leg + 1, values.length - 1)];
    const v = a + (b - a) * p;
    if (key === "turn") return v * 360;
    const rest = key.startsWith("scale") ? 1 : 0;
    // A fixed key plays as designed at any intensity (see frames.ts).
    return rest + (v - rest) * (track.fixed?.includes(key as "x") ? 1 : amplitude);
  };
  const poses: Pose[] = [];
  for (let leg = 0; leg < legs; leg += 1) {
    const ease = Array.isArray(track.ease?.[0])
      ? (track.ease as CubicBezier[])[leg]
      : ((track.ease as CubicBezier | undefined) ?? SWING_EASE);
    const progress =
      overshoot === undefined
        ? progressOf(ease, samples)
        : Array.from({ length: samples + 1 }, (_, i) => -overshoot + ((1 + 2 * overshoot) * i) / samples);
    for (const p of progress) {
      const scale = value("scale", leg, p);
      poses.push({
        x: value("x", leg, p),
        y: value("y", leg, p),
        scaleX: scale * value("scaleX", leg, p),
        scaleY: scale * value("scaleY", leg, p),
        rotate: value("rotate", leg, p) + value("turn", leg, p),
      });
    }
  }
  return poses;
}

/** Where a point goes in a pose, about a pivot. */
export function place([x, y]: Point, [px, py]: Point, pose: Pose): Point {
  const a = (pose.rotate * Math.PI) / 180;
  const [cos, sin] = [Math.cos(a), Math.sin(a)];
  const [dx, dy] = [x - px, y - py];
  return [px + pose.x + pose.scaleX * (dx * cos - dy * sin), py + pose.y + pose.scaleY * (dx * sin + dy * cos)];
}

/**
 * How far past the 24×24 box any part's stroke reaches at an intensity, in
 * viewBox units (0 or less: inside). `stroke` is the stroke width. With
 * `overshoot`, under any easing held to that overshoot (see posesOf).
 */
export function overflow(
  motion: IconMotion,
  art: ArtNode[],
  intensity: number,
  stroke = 1.5,
  samples = 48,
  overshoot?: number,
): number {
  const byPart = shapesByPart(art);
  let worst = -Infinity;
  for (const track of motion.steps.flat()) {
    const pivot = motion.parts[track.part].pivot ?? [12, 12];
    const points = (byPart[track.part] ?? []).flatMap((shape) => shapePoints(shape));
    for (const pose of posesOf(track, intensity, samples, overshoot)) {
      const half = (stroke / 2) * Math.max(Math.abs(pose.scaleX), Math.abs(pose.scaleY));
      for (const point of points) {
        const [qx, qy] = place(point, pivot, pose);
        worst = Math.max(worst, -(qx - half), qx + half - 24, -(qy - half), qy + half - 24);
      }
    }
  }
  return worst;
}

/** How far inside the box (viewBox units) an overshooting easing must keep every stroke, as measured here. */
export const OVERSHOOT_MARGIN = 0.05;

/** The most overshoot any icon's custom easing may have: a whole leg past its keyframe. */
export const MAX_OVERSHOOT = 1;

/**
 * How far a custom easing may carry each leg of an icon's motion past its
 * keyframes (a share of the leg, in hundredths, 0 to MAX_OVERSHOOT) and keep
 * every stroke inside the 24×24 box at its highest intensity. The catalog
 * writes it into the motion (`overshoot`); the runtime holds every curve and
 * spring to it.
 */
export function safeOvershoot(motion: IconMotion, art: ArtNode[]): number {
  if (!measured.has(motion.steps)) measured.set(motion.steps, new WeakMap());
  const byArt = measured.get(motion.steps)!;
  if (!byArt.has(art)) byArt.set(art, new Map());
  const byIntensity = byArt.get(art)!;
  const highest = motion.intensity?.max ?? 1;
  if (!byIntensity.has(highest)) byIntensity.set(highest, measureOvershoot(motion, art));
  return byIntensity.get(highest)!;
}

// Measured overshoots by steps, art and highest intensity (the source check and the catalog both ask).
const measured = new WeakMap<object, WeakMap<object, Map<number, number>>>();

function measureOvershoot(motion: IconMotion, art: ArtNode[]): number {
  const highest = motion.intensity?.max ?? 1;
  // Beyond the authored motion, keep MARGIN to spare: the outline samples curves, a browser draws them exactly.
  const fits = (overshoot: number) =>
    overflow(motion, art, highest, 1.5, 48, overshoot) <= (overshoot > 0 ? -OVERSHOOT_MARGIN : 1e-9);
  if (fits(MAX_OVERSHOOT)) return MAX_OVERSHOOT;
  // In hundredths: the largest that fits (0 when even a plain curve would not).
  let lo = 0;
  let hi = MAX_OVERSHOOT * 100;
  if (!fits(0)) return 0;
  while (hi - lo > 1) {
    const mid = Math.floor((lo + hi) / 2);
    if (fits(mid / 100)) lo = mid;
    else hi = mid;
  }
  return lo / 100;
}
