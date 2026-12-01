// The icon config: the core domain object. Its type is defined in the Engine
// runtime (it ships inside every exported component) and re-exported here;
// this module owns the defaults, the ranges, and the functions that keep a
// config inside them. It has no runtime imports, so the icon source check
// (lib/icons/source.ts) can run it under Node.
import type { IconConfig, Loop, Trigger } from "@/lib/engine";
import type { IconDials, IconSource } from "@/lib/icons/source";

export type { IconConfig, Loop, Trigger } from "@/lib/engine";
export type { IconDials } from "@/lib/icons/source";

export const TRIGGERS: readonly Trigger[] = ["hover", "click", "in-view", "mount", "manual"];

/** Every Loop setting, in the order the dial lists them: Off, On, Infinite. */
export const LOOPS: readonly Loop[] = [false, true, "infinite"];

/** Whether a value is a Loop setting. */
export const isLoop = (value: unknown): value is Loop => LOOPS.includes(value as Loop);

/** Every icon's defaults; an icon's motion file may override any field. */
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

/** The numeric fields, which have ranges. */
export type NumericField = "speed" | "intensity" | "size" | "strokeWidth";

/**
 * Every icon's ranges. Intensity's min and max are each icon's own (from its
 * motion; fixed at 1 when it has none); its step is shared.
 */
export const RANGES = {
  speed: { min: 0.5, max: 2, step: 0.05 },
  intensity: { min: 1, max: 1, step: 0.05 },
  size: { min: 16, max: 128, step: 1 },
  strokeWidth: { min: 1, max: 2.5, step: 0.25 },
} as const satisfies Record<NumericField, Range>;

/** What the editor and the URL need to know about an icon to tune it. */
export type IconTuning = {
  defaults: IconConfig;
  ranges: Record<NumericField, Range>;
  dials: IconDials;
};

/** An icon's defaults, ranges and dials, as its motion file declares them. */
export function tuningFor({ motion, dials, defaults }: Pick<IconSource, "motion" | "dials" | "defaults">): IconTuning {
  const { min, max } = motion.intensity ?? RANGES.intensity;
  return {
    defaults: { ...BASE_CONFIG, ...defaults },
    ranges: { ...RANGES, intensity: { ...RANGES.intensity, min, max } },
    dials,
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

/** Candidate values for a config, from anywhere (a link, the panel); each may be missing or wrong. */
export type ConfigCandidate = { [Field in keyof IconConfig]?: unknown };

/**
 * A config the icon can show, from candidate values over its defaults. A
 * missing or invalid value falls back to the default, numbers are clamped
 * and snapped into the icon's ranges, and dials the icon doesn't show
 * (Intensity, Loop) stay at its defaults. The URL state and the editor's
 * panel both read through it.
 */
export function fitConfig(values: ConfigCandidate, { defaults, ranges, dials }: IconTuning): IconConfig {
  const num = (field: NumericField) => {
    const value = values[field];
    return typeof value === "number" && Number.isFinite(value) ? clampToRange(value, ranges[field]) : defaults[field];
  };
  return {
    trigger: TRIGGERS.find((trigger) => trigger === values.trigger) ?? defaults.trigger,
    loop: dials.loop && isLoop(values.loop) ? values.loop : defaults.loop,
    speed: num("speed"),
    intensity: dials.intensity ? num("intensity") : defaults.intensity,
    size: num("size"),
    strokeWidth: num("strokeWidth"),
    color: typeof values.color === "string" && values.color ? values.color : defaults.color,
  };
}
