// The icon config: the core domain object. Its type is defined in the Engine
// runtime (it ships inside every exported component) and re-exported here;
// this module owns the defaults, the ranges, and the functions that keep a
// config inside them. Its runtime imports are plain TypeScript (no React, no
// Motion), so the icon source check (lib/icons/source.ts) can run it under Node.
import type { Easing, IconConfig, Loop, Trigger } from "@/lib/engine";
import { LOOP_COUNT, PACE, PHYSICS, leastDampingRatio, safeEasing } from "@/lib/engine/runtime-constants.generated";
import { cycleDuration, type Sampled } from "@/lib/icons/frames";
import type { IconDials, IconSource } from "@/lib/icons/source";

export type { Easing, IconConfig, Loop, Trigger } from "@/lib/engine";
export type { IconDials } from "@/lib/icons/source";

export const TRIGGERS: readonly Trigger[] = ["hover", "click", "in-view", "mount", "manual"];

/**
 * Loop's kinds, in the order the dial lists them: Off (`false`), On (`true`,
 * repeats while triggered), Infinite (`"infinite"`, never stops on its own),
 * and a count (a whole number of cycles, LOOP_COUNT.min to LOOP_COUNT.max,
 * played in all once triggered). One value, so repeat count and repeat
 * forever are never two dials meaning the same thing.
 */
export const LOOPS: readonly Exclude<Loop, number>[] = [false, true, "infinite"];

/** A counted loop's range. */
export const LOOP_COUNTS: Range = { ...LOOP_COUNT, step: 1 };

/** Whether a value is a Loop setting (a count must be a whole number in range). */
export const isLoop = (value: unknown): value is Loop =>
  LOOPS.includes(value as never) ||
  (Number.isInteger(value) && (value as number) >= LOOP_COUNT.min && (value as number) <= LOOP_COUNT.max);

/** Every icon's defaults, except Duration (each icon's own cycle); an icon's motion file may override any field. */
export const BASE_CONFIG: Omit<IconConfig, "duration"> = {
  trigger: "mount",
  loop: false,
  easing: "authored",
  delay: 0,
  repeatDelay: 0.6,
  intensity: 1,
  size: 24,
  strokeWidth: 1.5,
  absoluteStrokeWidth: false,
  color: "currentColor",
};

/** A numeric field's range, and the step its slider moves in. */
export type Range = { min: number; max: number; step: number };

/** A DialKit slider over a range: the tuple the editor's and the hero's dials take. */
export type Slider = [value: number, min: number, max: number, step: number];
export const slider = (value: number, { min, max, step }: Range): Slider => [value, min, max, step];

/** The numeric fields, which have ranges. */
export type NumericField = "duration" | "delay" | "repeatDelay" | "intensity" | "size" | "strokeWidth";

/**
 * Every icon's ranges. Duration's and Intensity's min and max are each icon's
 * own (half to twice its cycle; from its motion, fixed at 1 when it has
 * none); their steps are shared.
 */
export const RANGES = {
  duration: { min: 1, max: 1, step: 0.01 },
  delay: { min: 0, max: 5, step: 0.05 },
  repeatDelay: { min: 0, max: 5, step: 0.05 },
  intensity: { min: 1, max: 1, step: 0.05 },
  size: { min: 16, max: 128, step: 1 },
  strokeWidth: { min: 1, max: 2.5, step: 0.25 },
} as const satisfies Record<NumericField, Range>;

/** An icon's designed cycle in seconds, to the hundredth: its default Duration. */
export const designedDuration = (icon: Sampled) => Math.round(cycleDuration(icon) * 100) / 100;

/** Duration's range for a designed cycle: twice as fast to half as fast, in hundredths. */
export function durationRange(designed: number): Range {
  return {
    min: Math.ceil((designed / PACE.max) * 100 - 1e-6) / 100,
    max: Math.floor((designed / PACE.min) * 100 + 1e-6) / 100,
    step: RANGES.duration.step,
  };
}

/**
 * The ranges a custom easing's numbers may take for an icon, given its
 * overshoot (see IconMotion.overshoot). A curve's x is 0 to 1 and its y
 * -overshoot to 1 + overshoot; a spring's bounce stops where it would
 * overshoot more. A physical spring's damping has a floor that depends on
 * its stiffness and mass too: fitEasing applies it.
 */
export function easingRanges(overshoot: number) {
  return {
    x: { min: 0, max: 1, step: 0.01 },
    y: { min: -overshoot, max: 1 + overshoot, step: 0.01 },
    bounce: { min: 0, max: Math.floor((1 - leastDampingRatio(overshoot * 0.98)) * 100) / 100, step: 0.01 },
    stiffness: { ...PHYSICS.stiffness, step: 1 },
    damping: { ...PHYSICS.damping, step: 1 },
    mass: { ...PHYSICS.mass, step: 0.1 },
  } satisfies Record<string, Range>;
}

/** Which dials an icon shows: its own (Intensity, Loop), and those that follow from them. */
export type TuningDials = IconDials & {
  /** Repeat delay: only for an icon that loops. */
  repeatDelay: boolean;
};

/** What the editor and the URL need to know about an icon to tune it. */
export type IconTuning = {
  defaults: IconConfig;
  ranges: Record<NumericField, Range>;
  dials: TuningDials;
  /** How far a custom easing may overshoot each leg (a share of it): the icon's motion.overshoot. */
  overshoot: number;
  /** The ranges of a custom easing's numbers (see easingRanges). */
  easing: ReturnType<typeof easingRanges>;
};

/** An icon's defaults, ranges and dials, from its source (the motion file declares dials and defaults). */
export function tuningFor({
  motion,
  art,
  dials,
  defaults,
}: Pick<IconSource, "motion" | "art" | "dials" | "defaults">): IconTuning {
  const { min, max } = motion.intensity ?? RANGES.intensity;
  const overshoot = motion.overshoot ?? 0;
  // In the config's own field order (as fitConfig writes it), so a generated file reads the same either way.
  const { trigger, loop, ...rest } = BASE_CONFIG;
  return {
    defaults: { trigger, loop, duration: designedDuration({ motion, art }), ...rest, ...defaults },
    ranges: {
      ...RANGES,
      duration: durationRange(designedDuration({ motion, art })),
      intensity: { ...RANGES.intensity, min, max },
    },
    dials: { ...dials, repeatDelay: dials.loop },
    overshoot,
    easing: easingRanges(overshoot),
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

/** A Loop from any value: a kind as is, a number clamped to a whole count in range; else undefined. */
export function fitLoop(value: unknown): Loop | undefined {
  if (LOOPS.includes(value as never)) return value as Loop;
  if (typeof value !== "number" || !Number.isFinite(value)) return undefined;
  return clampToRange(Math.round(value), LOOP_COUNTS);
}

/**
 * An easing the icon can play, from any value: "authored", or a curve or
 * spring held to the icon's overshoot (each number clamped to the nearest
 * safe value; a physical spring's damping raised, then its stiffness
 * lowered, until it overshoots no more than allowed). Undefined for a value
 * that is no easing at all.
 */
export function fitEasing(value: unknown, overshoot: number): Easing | undefined {
  if (value === "authored") return value;
  const easing = safeEasing(value, overshoot);
  if (easing === "authored") return undefined;
  const round = (n: number, places = 4) => Number(n.toFixed(places));
  if (Array.isArray(easing)) return easing.map((n) => round(n)) as Easing;
  if (easing.type === "spring") return { type: "spring", bounce: round(easing.bounce) };
  // Rounded towards safety: damping up, stiffness down.
  return {
    type: "physics",
    stiffness: Math.floor(easing.stiffness * 1e4) / 1e4,
    damping: Math.ceil(easing.damping * 1e4) / 1e4,
    mass: round(easing.mass),
  };
}

/** Candidate values for a config, from anywhere (a link, the panel); each may be missing or wrong. */
export type ConfigCandidate = { [Field in keyof IconConfig]?: unknown };

/**
 * A config the icon can show, from candidate values over its defaults. A
 * missing or invalid value falls back to the default, numbers are clamped
 * and snapped into the icon's ranges, a custom easing is held to the icon's
 * overshoot, and dials the icon doesn't show (Intensity, Loop, Repeat delay)
 * stay at its defaults. The URL state and the editor's panel both read
 * through it.
 */
export function fitConfig(values: ConfigCandidate, { defaults, ranges, dials, overshoot }: IconTuning): IconConfig {
  const num = (field: NumericField) => {
    const value = values[field];
    return typeof value === "number" && Number.isFinite(value) ? clampToRange(value, ranges[field]) : defaults[field];
  };
  return {
    trigger: TRIGGERS.find((trigger) => trigger === values.trigger) ?? defaults.trigger,
    loop: dials.loop ? (fitLoop(values.loop) ?? defaults.loop) : defaults.loop,
    duration: num("duration"),
    easing: fitEasing(values.easing, overshoot) ?? defaults.easing,
    delay: num("delay"),
    repeatDelay: dials.repeatDelay ? num("repeatDelay") : defaults.repeatDelay,
    intensity: dials.intensity ? num("intensity") : defaults.intensity,
    size: num("size"),
    strokeWidth: num("strokeWidth"),
    absoluteStrokeWidth:
      typeof values.absoluteStrokeWidth === "boolean" ? values.absoluteStrokeWidth : defaults.absoluteStrokeWidth,
    color: typeof values.color === "string" && values.color ? values.color : defaults.color,
  };
}
