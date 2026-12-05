// An icon's motion sampled at a point of its cycle, deterministically (no
// clock, no Motion): each part's pose and each drawn shape's progress at a
// share of the cycle, the way the runtime plays it (steps one after another,
// tracks with their delay, times and per-leg easing, intensity scaling how
// far values stray from rest, a turn spun whole and unscaled), with the
// config's Easing and Duration: the runtime's own helpers (shared through
// runtime-constants.generated) hold a custom easing to the icon's overshoot
// and time a spring to each leg. playbackAt places a moment of a play
// (Delay, cycles, Repeat delay) in its cycle. The dev contact sheet renders
// its frames from it and the frame-capture e2e measures them. Plain
// TypeScript (no React, no Motion).
import type { ArtNode, CubicBezier, Ease, Easing, IconMotion, MotionTrack } from "@/lib/engine";
import {
  DRAW_EASE,
  PACE,
  RETRACT_EASE,
  SWING_EASE,
  clamp,
  customEase,
  safeEasing,
  trackSeconds,
} from "@/lib/engine/runtime-constants.generated";
import type { Pose } from "./outline";
import { shapesByPart } from "./outline";

export type { Pose };

/** A part at one moment: its pose, and for a drawn part each shape's drawn share (0 to 1), in DOM order. */
/** `draw` is each shape's drawn share; `drawFromEnd`, whether that share runs to the shape's end rather than from its start. */
export type PartFrame = Pose & { draw?: number[]; drawFromEnd?: boolean[] };

export type Frame = Record<string, PartFrame>;

/** What frameAt needs of an icon (a catalog entry will do). */
export type Sampled = { motion: IconMotion; art: ArtNode[] };

/** The config fields that change a frame beyond intensity: Easing, and Duration (it times a physical spring's legs). */
export type FrameOptions = { easing?: Easing; duration?: number };

const REST_POSE: Pose = { x: 0, y: 0, scaleX: 1, scaleY: 1, rotate: 0 };

/** An easing as a function of time (0 to 1); a cubic-bezier solved for x like CSS and Motion do. */
export function easing(ease: Ease): (t: number) => number {
  if (typeof ease === "function") return ease;
  const [x1, y1, x2, y2] = ease;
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

/** How long a track keeps its step busy, in seconds as designed (a draw staggers its shapes). */
const span = (track: MotionTrack, shapes: Record<string, ArtNode[]>) =>
  trackSeconds(track, shapes[track.part]?.length ?? 0);

/** Each step's start, and the cycle's length, in seconds as designed. */
function timeline(motion: IconMotion, shapes: Record<string, ArtNode[]>) {
  const starts: number[] = [];
  let at = 0;
  for (const step of motion.steps) {
    starts.push(at);
    at += Math.max(0, ...step.map((track) => span(track, shapes)));
  }
  return { starts, total: at };
}

/** One cycle's length in seconds as designed (a loop's repeat delay not included). */
export const cycleDuration = ({ motion, art }: Sampled) => timeline(motion, shapesByPart(art)).total;

const clamp01 = (value: number) => Math.min(1, Math.max(0, value));

/**
 * How a track's legs ease: as authored, or every leg alike by a custom
 * easing (a spring timed to the leg's own seconds, `seconds` being the
 * track's at the played pace).
 */
type LegEase = (leg: number, authored: CubicBezier, legShare: number) => Ease;

/** A keyframe track's values at a share (0 to 1) of its own duration. */
function valuesAt(
  track: Extract<MotionTrack, { keyframes: object }>,
  share: number,
  intensity: number,
  legEase: LegEase,
) {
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
    const authored = Array.isArray(track.ease?.[0])
      ? (track.ease as CubicBezier[])[leg]
      : ((track.ease as CubicBezier | undefined) ?? SWING_EASE);
    const value = values[leg] + (values[leg + 1] - values[leg]) * easing(legEase(leg, authored, width))(local);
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
 * intensity, with the config's Easing and Duration (by default as authored).
 * 0 and 1 are the cycle's first and last frames: the static art for a motion
 * that starts and ends at rest (a turn shows its end angle, so a measure can
 * check its symmetry).
 */
export function frameAt(
  { motion, art }: Sampled,
  progress: number,
  intensity = 1,
  { easing: asked = "authored", duration }: FrameOptions = {},
): Frame {
  const shapes = shapesByPart(art);
  const { starts, total } = timeline(motion, shapes);
  const t = clamp01(progress) * total;
  // As the runtime: the pace Duration sets, and the easing held to the icon's overshoot.
  const pace = duration && duration > 0 && total > 0 ? clamp(total / duration, PACE.min, PACE.max) : 1;
  const custom = safeEasing(asked, motion.overshoot);
  const tuned = (seconds: number, authored: Ease) => (custom === "authored" ? authored : customEase(custom, seconds / pace));
  const frame: Frame = {};
  for (const part of Object.keys(motion.parts)) frame[part] = { ...REST_POSE };
  motion.steps.forEach((step, i) => {
    for (const track of step) {
      const part = frame[track.part];
      if (!part) continue;
      const local = t - starts[i] - (track.delay ?? 0);
      if (track.draw) {
        const count = shapes[track.part]?.length ?? 0;
        const ease = easing(
          tuned(track.duration, track.ease && !Array.isArray(track.ease[0]) ? (track.ease as CubicBezier) : DRAW_EASE),
        );
        const retractEase = easing(tuned(track.retract?.duration ?? 0, track.retract?.ease ?? RETRACT_EASE));
        // Before its step starts the part is still the static art; from then on it draws.
        const fromEnd = track.from === "end";
        const drawFromEnd: boolean[] = [];
        const draw = Array.from({ length: count }, (_, k) => {
          drawFromEnd[k] = fromEnd;
          if (t < starts[i]) return 1;
          const order = fromEnd ? count - 1 - k : k;
          const own = local - order * (track.stagger ?? 0);
          const back = track.retract?.duration ?? 0;
          // A retract takes the full stroke back from its tip before the draw;
          // an onward one clears it from where the draw starts, so what is left runs to the far end.
          if (track.retract && own < back) {
            if (track.retract.onward) drawFromEnd[k] = !fromEnd;
            return 1 - retractEase(clamp01(own / back));
          }
          return ease(clamp01((own - back) / track.duration));
        });
        part.draw = draw;
        part.drawFromEnd = drawFromEnd;
        continue;
      }
      if (t < starts[i]) continue;
      const values = valuesAt(track, clamp01(local / track.duration), intensity, (_, authored, legShare) =>
        tuned(track.duration * legShare, authored),
      );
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

/** Where a moment of a play falls: in its delay, in a cycle (which, and how far through), resting between cycles, or done. */
export type Playback =
  | { phase: "delay" | "rest" | "done"; cycle: number; progress: 0 | 1 }
  | { phase: "cycle"; cycle: number; progress: number };

/**
 * Where `seconds` after a trigger falls in a play, as the runtime plays it
 * uninterrupted: Delay first, then cycles of `duration` seconds with
 * `repeatDelay` seconds of rest between them, `cycles` of them in all
 * (Infinity for a loop that keeps going). Progress is the share of the
 * cycle, for frameAt; a rest or the end is the static frame.
 */
export function playbackAt(
  seconds: number,
  { delay = 0, duration, repeatDelay = 0, cycles = 1 }: { delay?: number; duration: number; repeatDelay?: number; cycles?: number },
): Playback {
  if (seconds < delay) return { phase: "delay", cycle: 0, progress: 0 };
  const since = seconds - delay;
  const period = duration + repeatDelay;
  const cycle = period > 0 ? Math.floor(since / period) : 0;
  if (cycle >= cycles) return { phase: "done", cycle: cycles - 1, progress: 1 };
  const into = since - cycle * period;
  if (into >= duration) {
    return cycle + 1 >= cycles ? { phase: "done", cycle, progress: 1 } : { phase: "rest", cycle, progress: 1 };
  }
  return { phase: "cycle", cycle, progress: duration > 0 ? into / duration : 1 };
}
