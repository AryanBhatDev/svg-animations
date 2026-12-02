// The editor's DialKit panel: maps an icon's config to DialKit controls and
// DialKit's returned values back to the config. The panel shows only the
// dials the icon supports, in this order:
//   Replay, Reset to default, Trigger,
//   Timing: Duration, Easing (Authored | Custom), Curve (when Custom), Delay,
//   Intensity (when the motion scales),
//   Loop (Off | On | Infinite | Count), Count (when Count), Repeat delay (when it loops),
//   Size, Stroke width, Absolute stroke width, Colour.
//
// Easing: "Authored" (the icon's own per-leg eases) has no DialKit
// equivalent, so it is a select of its own; Custom reveals DialKit's
// transition control (Easing curve with its editable graph and typed Bézier
// coordinates, Time spring, Physics). Duration exists once, in Timing: the
// transition's own duration slider is hidden (editor.css) and its value
// follows the config's Duration (panelValues), so the graph matches.
//
// DialKit has no conditional controls: the Curve and Count controls come and
// go by rebuilding the panel config from `panelLayout(config)`.
import {
  type Easing,
  fitConfig,
  type IconConfig,
  type IconTuning,
  LOOP_COUNTS,
  type Loop,
  type Range,
  type Trigger,
  TRIGGERS,
} from "@/lib/config";

type Slider = [number, number, number, number];

/** A DialKit slider over one of the icon's ranges (the URL state clamps into the same ones). */
const slider = (value: number, { min, max, step }: Range): Slider => [value, min, max, step];

/** The swatch shown while "Use Custom Color" is off, until one is picked. */
const FALLBACK_SWATCH = "#10b981";

/**
 * DialKit treats only real colour strings as colour controls (`currentColor`
 * would become a text field), so the colour is a "Use Custom Color" toggle
 * beside a swatch: on uses the swatch, off uses `currentColor`.
 */
function colourToPanel(color: string) {
  const hasCustomColour = color !== "currentColor";
  return {
    /** For the controls: the swatch needs a real colour even while it is off. */
    controls: { useCustomColor: hasCustomColour, color: hasCustomColour ? color : FALLBACK_SWATCH },
    /** For `setValues`: the swatch keeps its last pick while the colour is `currentColor`. */
    values: { useCustomColor: hasCustomColour, ...(hasCustomColour && { color }) },
  };
}

function colourFromPanel({ useCustomColor, color }: { useCustomColor: boolean; color: string }): string {
  return useCustomColor ? color : "currentColor";
}

const TRIGGER_LABELS: Record<Trigger, string> = {
  hover: "Hover",
  click: "Click",
  "in-view": "In view",
  mount: "Mount",
  manual: "Manual",
};

/** Every trigger, in the order the panel lists them. */
export const TRIGGER_OPTIONS = TRIGGERS.map((value) => ({ value, label: TRIGGER_LABELS[value] }));

/** The Loop dial's options: Off, On (repeats while triggered), Infinite (never stops on its own), Count (a set number of cycles). */
export const LOOP_OPTIONS = [
  { value: "off", label: "Off" },
  { value: "on", label: "On" },
  { value: "infinite", label: "Infinite" },
  { value: "count", label: "Count" },
] as const;

/** The count Loop Count starts at. */
const DEFAULT_COUNT = 3;

type LoopOption = (typeof LOOP_OPTIONS)[number]["value"];

const loopToPanel = (loop: Loop): LoopOption =>
  loop === "infinite" ? "infinite" : typeof loop === "number" ? "count" : loop ? "on" : "off";

/** A Loop dial value (and Count) as the config's Loop; anything else is undefined (fitConfig keeps the default). */
function loopFromPanel(value: string | undefined, count: number | undefined): Loop | undefined {
  if (value === "count") return count ?? DEFAULT_COUNT;
  return value === "infinite" ? "infinite" : value === "on" ? true : value === "off" ? false : undefined;
}

/** The Easing dial's options: the icon's own eases, or one custom curve or spring for every leg. */
export const EASING_OPTIONS = [
  { value: "authored", label: "Authored" },
  { value: "custom", label: "Custom" },
] as const;

/** The curve Custom starts at (stays inside every icon's box: no overshoot). */
export const DEFAULT_CURVE: [number, number, number, number] = [0.4, 0, 0.2, 1];

/** DialKit's transition value (its TransitionConfig). */
export type Transition =
  | { type: "easing"; duration: number; ease: [number, number, number, number] }
  | { type: "spring"; visualDuration?: number; bounce?: number; stiffness?: number; damping?: number; mass?: number };

/** A custom easing as DialKit's transition, carrying the config's Duration where DialKit plots one. */
function transitionOf(easing: Exclude<Easing, "authored">, duration: number): Transition {
  if (Array.isArray(easing)) return { type: "easing", duration, ease: [...easing] as [number, number, number, number] };
  if (easing.type === "spring") return { type: "spring", visualDuration: duration, bounce: easing.bounce };
  const { stiffness, damping, mass } = easing;
  return { type: "spring", stiffness, damping, mass };
}

/** DialKit's transition as a candidate easing (fitConfig clamps it to the icon). */
function easingOf(curve: Transition): unknown {
  if (curve.type === "easing") return curve.ease;
  if (curve.stiffness !== undefined || curve.damping !== undefined || curve.mass !== undefined) {
    return { type: "physics", stiffness: curve.stiffness, damping: curve.damping, mass: curve.mass };
  }
  return { type: "spring", bounce: curve.bounce };
}

const REPLAY = "replay";
const RESET = "reset";

export type PanelAction = "replay" | "reset";

/** What a DialKit action path asks for. */
export function panelAction(path: string): PanelAction | undefined {
  return path === REPLAY || path === RESET ? path : undefined;
}

/**
 * Which conditional controls the panel shows: Curve when Easing is Custom,
 * Count when Loop is a count, Repeat delay whenever it loops at all.
 */
export type PanelLayout = { custom: boolean; count: boolean; repeats: boolean };

export const panelLayout = (config: Pick<IconConfig, "easing" | "loop">): PanelLayout => ({
  custom: config.easing !== "authored",
  count: typeof config.loop === "number",
  repeats: config.loop !== false,
});

/** Whether two layouts show the same controls. */
export const sameLayout = (a: PanelLayout, b: PanelLayout) =>
  a.custom === b.custom && a.count === b.count && a.repeats === b.repeats;

/** The icon's panel at its defaults, laid out for the given conditional controls. */
export function panelConfig({ defaults, ranges, dials }: IconTuning, layout: PanelLayout = panelLayout(defaults)) {
  const curve = defaults.easing === "authored" ? DEFAULT_CURVE : defaults.easing;
  return {
    [REPLAY]: { type: "action" as const, label: "Replay" },
    [RESET]: { type: "action" as const, label: "Reset to default" },
    trigger: { type: "select" as const, options: TRIGGER_OPTIONS, default: defaults.trigger },
    Timing: {
      duration: slider(defaults.duration, ranges.duration),
      easing: { type: "select" as const, options: [...EASING_OPTIONS], default: layout.custom ? "custom" : "authored" },
      ...(layout.custom && { curve: transitionOf(curve, defaults.duration) }),
      delay: slider(defaults.delay, ranges.delay),
    },
    ...(dials.intensity && { intensity: slider(defaults.intensity, ranges.intensity) }),
    ...(dials.loop && {
      loop: { type: "select" as const, options: [...LOOP_OPTIONS], default: loopToPanel(defaults.loop) },
      ...(layout.count && {
        count: slider(typeof defaults.loop === "number" ? defaults.loop : DEFAULT_COUNT, LOOP_COUNTS),
      }),
      ...(layout.repeats && { repeatDelay: slider(defaults.repeatDelay, ranges.repeatDelay) }),
    }),
    size: slider(defaults.size, ranges.size),
    strokeWidth: slider(defaults.strokeWidth, ranges.strokeWidth),
    absoluteStrokeWidth: defaults.absoluteStrokeWidth,
    Colour: colourToPanel(defaults.color).controls,
  };
}

export type PanelValues = {
  trigger?: string;
  Timing?: { duration?: number; easing?: string; curve?: Transition; delay?: number };
  intensity?: number;
  loop?: string;
  count?: number;
  repeatDelay?: number;
  size?: number;
  strokeWidth?: number;
  absoluteStrokeWidth?: boolean;
  Colour?: { useCustomColor: boolean; color: string };
};

/** The easing the panel shows: Authored, or Custom's curve (the starting curve until DialKit shows one). */
function easingFromPanel(Timing: PanelValues["Timing"]): unknown {
  if (Timing?.easing === "authored") return "authored";
  if (Timing?.easing !== "custom") return undefined;
  return Timing.curve ? easingOf(Timing.curve) : DEFAULT_CURVE;
}

/**
 * The config the panel shows. Dials the icon doesn't have keep its defaults,
 * every number is clamped into the icon's range, and a custom easing is held
 * to the icon's safe overshoot.
 */
export function configFromPanel(
  { Colour, Timing, loop, count, ...values }: PanelValues,
  tuning: IconTuning,
): IconConfig {
  return fitConfig(
    {
      ...values,
      duration: Timing?.duration,
      easing: easingFromPanel(Timing),
      delay: Timing?.delay,
      loop: loopFromPanel(loop, count),
      color: Colour && colourFromPanel(Colour),
    },
    tuning,
  );
}

/** The inverse of configFromPanel: values to hand DialKit's `setValues` (for the panel laid out by panelLayout(config)). */
export function panelValues(config: IconConfig, { dials }: IconTuning) {
  return {
    trigger: config.trigger,
    Timing: {
      duration: config.duration,
      easing: config.easing === "authored" ? "authored" : "custom",
      ...(config.easing !== "authored" && { curve: transitionOf(config.easing, config.duration) }),
      delay: config.delay,
    },
    ...(dials.intensity && { intensity: config.intensity }),
    ...(dials.loop && {
      loop: loopToPanel(config.loop),
      ...(typeof config.loop === "number" && { count: config.loop }),
      ...(config.loop !== false && { repeatDelay: config.repeatDelay }),
    }),
    size: config.size,
    strokeWidth: config.strokeWidth,
    absoluteStrokeWidth: config.absoluteStrokeWidth,
    Colour: colourToPanel(config.color).values,
  };
}
