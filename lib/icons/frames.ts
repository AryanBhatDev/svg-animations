// An icon's motion sampled at a point of its cycle, deterministically (no
// clock, no Motion): each part's pose and each drawn shape's progress at a
// share of the cycle, the way the runtime plays it at speed 1 (steps one
// after another, tracks with their delay, times and per-leg cubic-bezier
// easing, intensity scaling how far values stray from rest, a turn spun whole
// and unscaled). The dev contact sheet renders its frames from it and the
// frame-capture e2e measures them. Plain TypeScript (no React, no Motion).
import type { ArtNode, CubicBezier, IconMotion, MotionTrack } from "@/lib/engine";
import { DRAW_EASE, RETRACT_EASE, SWING_EASE } from "@/lib/engine/runtime-constants.generated";
import type { Pose } from "./outline";
import { shapesByPart } from "./outline";

export type { Pose };

/** A part at one moment: its pose, and for a drawn part each shape's drawn share (0 to 1), in DOM order. */
export type PartFrame = Pose & { draw?: number[] };

export type Frame = Record<string, PartFrame>;

/** What frameAt needs of an icon (a catalog entry will do). */
export type Sampled = { motion: IconMotion; art: ArtNode[] };

const REST_POSE: Pose = { x: 0, y: 0, scaleX: 1, scaleY: 1, rotate: 0 };

/** A cubic-bezier easing as a function of time (0 to 1), solved for x like CSS and Motion do. */
export function easing([x1, y1, x2, y2]: CubicBezier): (t: number) => number {
  const at = (a: number, b: number, s: number) => 3 * (1 - s) ** 2 * s * a + 3 * (1 - s) * s ** 2 * b + s ** 3;
  return (t) => {
    if (t <= 0) return 0;
    if (t >= 1) return 1;
    let lo = 0;
    let hi = 1;
    let s = t;
    for (let i = 0; i < 60; i += 1) {
      s = (lo + hi) / 2;
      if (at(x1, x2, s) < t) lo = s;
      else hi = s;
    }
    return at(y1, y2, s);
  };
}

/** How long a track keeps its step busy, in seconds at speed 1 (a draw staggers its shapes). */
const span = (track: MotionTrack, shapes: Record<string, ArtNode[]>) =>
  (track.delay ?? 0) +
  track.duration +
  (track.draw ? (track.retract?.duration ?? 0) : 0) +
  (track.draw ? Math.max(0, (shapes[track.part]?.length ?? 0) - 1) * (track.stagger ?? 0) : 0);

/** Each step's start, and the cycle's length, in seconds at speed 1. */
function timeline(motion: IconMotion, shapes: Record<string, ArtNode[]>) {
  const starts: number[] = [];
  let at = 0;
  for (const step of motion.steps) {
    starts.push(at);
    at += Math.max(0, ...step.map((track) => span(track, shapes)));
  }
  return { starts, total: at };
}

/** One cycle's length in seconds at speed 1 (a loop's rest beat not included). */
export const cycleDuration = ({ motion, art }: Sampled) => timeline(motion, shapesByPart(art)).total;

const clamp01 = (value: number) => Math.min(1, Math.max(0, value));

/** A keyframe track's values at a share (0 to 1) of its own duration. */
function valuesAt(track: Extract<MotionTrack, { keyframes: object }>, share: number, intensity: number) {
  const out: Record<string, number> = {};
  const amplitude = track.keyframes.turn ? 1 : intensity;
  for (const [key, values] of Object.entries(track.keyframes) as [string, number[] | undefined][]) {
    if (!values) continue;
    const legs = values.length - 1;
    const times = track.times ?? values.map((_, i) => i / legs);
    let leg = 0;
    while (leg < legs - 1 && share > times[leg + 1]) leg += 1;
    const width = times[leg + 1] - times[leg];
    const local = width > 0 ? clamp01((share - times[leg]) / width) : 1;
    const ease = Array.isArray(track.ease?.[0])
      ? (track.ease as CubicBezier[])[leg]
      : ((track.ease as CubicBezier | undefined) ?? SWING_EASE);
    const value = values[leg] + (values[leg + 1] - values[leg]) * easing(ease)(local);
    if (key === "turn") out.rotate = value * 360;
    else {
      const rest = key.startsWith("scale") ? 1 : 0;
      out[key] = rest + (value - rest) * (track.fixed?.includes(key as "x") ? 1 : amplitude);
    }
  }
  return out;
}

/**
 * Every part of an icon at `progress` (0 to 1) of one cycle, at an
 * intensity. 0 and 1 are the cycle's first and last frames: the static art
 * for a motion that starts and ends at rest (a turn shows its end angle, so a
 * measure can check its symmetry).
 */
export function frameAt({ motion, art }: Sampled, progress: number, intensity = 1): Frame {
  const shapes = shapesByPart(art);
  const { starts, total } = timeline(motion, shapes);
  const t = clamp01(progress) * total;
  const frame: Frame = {};
  for (const part of Object.keys(motion.parts)) frame[part] = { ...REST_POSE };
  motion.steps.forEach((step, i) => {
    for (const track of step) {
      const part = frame[track.part];
      if (!part) continue;
      const local = t - starts[i] - (track.delay ?? 0);
      if (track.draw) {
        const count = shapes[track.part]?.length ?? 0;
        const ease = easing(track.ease && !Array.isArray(track.ease[0]) ? (track.ease as CubicBezier) : DRAW_EASE);
        const retractEase = easing(track.retract?.ease ?? RETRACT_EASE);
        // Before its step starts the part is still the static art; from then on it draws.
        const draw = Array.from({ length: count }, (_, k) => {
          if (t < starts[i]) return 1;
          const order = track.from === "end" ? count - 1 - k : k;
          const own = local - order * (track.stagger ?? 0);
          const back = track.retract?.duration ?? 0;
          // A retract takes the full stroke back from its tip before the draw.
          if (track.retract && own < back) return 1 - retractEase(clamp01(own / back));
          return ease(clamp01((own - back) / track.duration));
        });
        part.draw = draw;
        continue;
      }
      if (t < starts[i]) continue;
      const values = valuesAt(track, clamp01(local / track.duration), intensity);
      const scale = values.scale ?? 1;
      Object.assign(part, {
        x: values.x ?? 0,
        y: values.y ?? 0,
        scaleX: scale * (values.scaleX ?? 1),
        scaleY: scale * (values.scaleY ?? 1),
        rotate: values.rotate ?? 0,
      });
    }
  });
  return frame;
}

const round = (value: number) => Number(value.toFixed(4));

/**
 * A pose as an SVG transform about the part's pivot, in Motion's order
 * (translate, then scale, then rotate); undefined at rest.
 */
export function partTransform([px, py]: [number, number], pose: Pose): string | undefined {
  if (pose.x === 0 && pose.y === 0 && pose.scaleX === 1 && pose.scaleY === 1 && pose.rotate === 0) return undefined;
  return `translate(${round(px + pose.x)} ${round(py + pose.y)}) scale(${round(pose.scaleX)} ${round(pose.scaleY)}) rotate(${round(pose.rotate)}) translate(${-px} ${-py})`;
}
