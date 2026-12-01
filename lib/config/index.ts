// The icon config: the core domain object. Its type is defined in the Engine
// runtime (it ships inside every exported component) and re-exported here;
// this module owns the defaults, the ranges, and the one function that keeps
// a value inside them.
import type { IconConfig, IconMotion, Trigger } from "@/lib/engine";

export type { IconConfig, Trigger } from "@/lib/engine";

export const TRIGGERS: readonly Trigger[] = ["hover", "click", "in-view", "mount", "manual"];

/** Every icon's defaults; an icon's motion may override trigger, loop, speed and intensity. */
export const BASE_CONFIG: IconConfig = {
  trigger: "hover",
  loop: false,
  speed: 1,
  intensity: 1,
  size: 24,
  strokeWidth: 1.5,
  color: "currentColor",
};

/** A numeric field's range, and the step its slider moves in. */
export type Range = { min: number; max: number; step: number };

/** The ranges shared by every icon (intensity's is each icon's own, see rangesFor). */
export const RANGES = {
  speed: { min: 0.5, max: 2, step: 0.05 },
  size: { min: 16, max: 128, step: 1 },
  strokeWidth: { min: 1, max: 2.5, step: 0.25 },
} as const satisfies Record<string, Range>;

/** Which dials an icon shows: Intensity and Loop only when its motion supports them. */
export type IconDials = { intensity: boolean; loop: boolean };

/** What the editor and the URL need to know about an icon to tune it. */
export type IconTuning = {
  defaults: IconConfig;
  ranges: { speed: Range; intensity: Range; size: Range; strokeWidth: Range };
  dials: IconDials;
};

/** An icon's defaults, ranges and dials, from its motion. */
export function tuningFor(motion: IconMotion): IconTuning {
  const intensity = motion.intensity ?? { min: 1, max: 1 };
  const defaults: IconConfig = { ...BASE_CONFIG, ...motion.defaults };
  if (!motion.seamless) defaults.loop = false;
  return {
    defaults,
    ranges: { ...RANGES, intensity: { ...intensity, step: 0.05 } },
    dials: { intensity: !!motion.intensity && intensity.max > intensity.min, loop: motion.seamless },
  };
}

/**
 * Clamps a value into a range and snaps it to the range's step, the same way
 * DialKit's sliders do (steps counted from `min`, the range's ends kept as
 * is). The dials and URL parsing both use it, so a shared link opens with
 * values the panel can show.
 */
export function clampToRange(value: number, { min, max, step }: Range): number {
  const clamped = Math.min(max, Math.max(min, value));
  if (!step || clamped === min || clamped === max) return clamped;
  const snapped = min + Math.round((clamped - min) / step) * step;
  return Math.min(max, Math.max(min, Number(snapped.toPrecision(14))));
}
