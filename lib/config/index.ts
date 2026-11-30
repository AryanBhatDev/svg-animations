// The animation config: the core domain object. Its types are defined in the
// Engine runtime (they ship inside every exported component) and re-exported
// here; this module owns the defaults and the value ranges.
import type { AnimatedIconConfig, AnimationLayer, LayerTransition } from "@/lib/engine";

export type {
  AnimatedIconConfig,
  AnimatedIconConfigOverride,
  AnimationLayer,
  Choreography,
  ChoreographyPart,
  ChoreographyTrack,
  CustomMotion,
  IconStyle,
  LayerTransition,
  Preset,
  Trigger,
} from "@/lib/engine";

export const defaultLayer: AnimationLayer = {
  preset: "draw",
  target: "parts",
  stagger: 0.08,
  start: "after",
  transition: { type: "tween", duration: 0.5, ease: [0.22, 1, 0.36, 1] },
  delay: 0,
  repeat: 0,
  repeatDelay: 0,
};

export const defaultConfig: AnimatedIconConfig = {
  trigger: "hover",
  style: { size: 24, strokeWidth: 2, absoluteStrokeWidth: false, color: "currentColor" },
  layers: [defaultLayer],
};

/** A tween's cubic-bezier easing: `[x1, y1, x2, y2]`. */
export type Ease = Extract<LayerTransition, { type: "tween" }>["ease"];

/** A numeric field's range, and the step its slider moves in (if it has one). */
export type Range = { min: number; max: number; step?: number };

/**
 * The one set of ranges for every numeric config field. The editor's sliders
 * are built from these and the URL state fits parsed values into them, so a
 * shared link opens with exactly the values the panel can show (DialKit
 * clamps and snaps slider values to the slider's range and step).
 * The transition fields have no step: DialKit's transition control keeps
 * whatever value it is given.
 */
export const RANGES = {
  size: { min: 8, max: 256, step: 1 },
  strokeWidth: { min: 0.25, max: 4, step: 0.25 },
  stagger: { min: 0, max: 1, step: 0.01 },
  delay: { min: 0, max: 5, step: 0.05 },
  /** Or `Infinity` (repeat forever). */
  repeat: { min: 0, max: 10, step: 1 },
  repeatDelay: { min: 0, max: 5, step: 0.05 },
  bounce: { min: 0, max: 1 },
  visualDuration: { min: 0.01, max: 30 },
  duration: { min: 0.01, max: 30 },
  easeX: { min: 0, max: 1 },
  easeY: { min: -5, max: 5 },
  /** A Custom animation's speed and intensity (1 = as designed). */
  speed: { min: 0.25, max: 3, step: 0.05 },
  intensity: { min: 0.25, max: 2, step: 0.05 },
} as const satisfies Record<string, Range>;

/**
 * Clamps a value into a range and snaps it to the range's step, the same way
 * DialKit's sliders do (steps counted from `min`, the range's ends kept as is).
 */
export function fitToRange(value: number, { min, max, step }: Range): number {
  const clamped = Math.min(max, Math.max(min, value));
  if (!step || clamped === min || clamped === max) return clamped;
  const snapped = min + Math.round((clamped - min) / step) * step;
  return Math.min(max, Math.max(min, Number(snapped.toPrecision(14))));
}
