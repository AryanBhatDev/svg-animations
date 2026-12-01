// The editor's DialKit panel: maps an icon's config to DialKit controls and
// DialKit's returned values back to the config. The panel shows only the
// dials the icon supports: Trigger, Speed, Intensity (when the motion scales),
// Loop (when it loops seamlessly), Size, Stroke width and Colour, with Replay
// and Reset at the top.
import { clampToRange, type IconConfig, type IconTuning, type Range, type Trigger } from "@/lib/config";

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

/** Every trigger, in the order the panel lists them. */
export const TRIGGER_OPTIONS: { value: Trigger; label: string }[] = [
  { value: "hover", label: "Hover" },
  { value: "click", label: "Click" },
  { value: "in-view", label: "In view" },
  { value: "mount", label: "Mount" },
  { value: "manual", label: "Manual" },
];

function triggerFromPanel(value: unknown, fallback: Trigger): Trigger {
  return TRIGGER_OPTIONS.find((option) => option.value === value)?.value ?? fallback;
}

const REPLAY = "replay";
const RESET = "reset";

export type PanelAction = "replay" | "reset";

/** What a DialKit action path asks for. */
export function panelAction(path: string): PanelAction | undefined {
  return path === REPLAY || path === RESET ? path : undefined;
}

/** The icon's panel, at its defaults. */
export function panelConfig({ defaults, ranges, dials }: IconTuning) {
  return {
    [REPLAY]: { type: "action" as const, label: "Replay" },
    [RESET]: { type: "action" as const, label: "Reset to default" },
    trigger: { type: "select" as const, options: TRIGGER_OPTIONS, default: defaults.trigger },
    speed: slider(defaults.speed, ranges.speed),
    ...(dials.intensity && { intensity: slider(defaults.intensity, ranges.intensity) }),
    ...(dials.loop && { loop: defaults.loop }),
    size: slider(defaults.size, ranges.size),
    strokeWidth: slider(defaults.strokeWidth, ranges.strokeWidth),
    Colour: colourToPanel(defaults.color).controls,
  };
}

export type PanelValues = {
  trigger?: string;
  speed?: number;
  intensity?: number;
  loop?: boolean;
  size?: number;
  strokeWidth?: number;
  Colour?: { useCustomColor: boolean; color: string };
};

/**
 * The config the panel shows. Dials the icon doesn't have keep its defaults,
 * and every number is clamped into the icon's range.
 */
export function configFromPanel(values: PanelValues, { defaults, ranges, dials }: IconTuning): IconConfig {
  const num = (value: number | undefined, fallback: number, range: Range) =>
    typeof value === "number" ? clampToRange(value, range) : fallback;
  return {
    trigger: triggerFromPanel(values.trigger, defaults.trigger),
    loop: dials.loop ? (values.loop ?? defaults.loop) : defaults.loop,
    speed: num(values.speed, defaults.speed, ranges.speed),
    intensity: dials.intensity ? num(values.intensity, defaults.intensity, ranges.intensity) : defaults.intensity,
    size: num(values.size, defaults.size, ranges.size),
    strokeWidth: num(values.strokeWidth, defaults.strokeWidth, ranges.strokeWidth),
    color: values.Colour ? colourFromPanel(values.Colour) : defaults.color,
  };
}

/** The inverse of configFromPanel: values to hand DialKit's `setValues`. */
export function panelValues(config: IconConfig, { dials }: IconTuning) {
  return {
    trigger: config.trigger,
    speed: config.speed,
    ...(dials.intensity && { intensity: config.intensity }),
    ...(dials.loop && { loop: config.loop }),
    size: config.size,
    strokeWidth: config.strokeWidth,
    Colour: colourToPanel(config.color).values,
  };
}
