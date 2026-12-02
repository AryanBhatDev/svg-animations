// The editor's DialKit panel: maps an icon's config to DialKit controls and
// DialKit's returned values back to the config. The panel shows only the
// dials the icon supports: Trigger, Duration, Intensity (when the motion scales),
// Loop (when it loops seamlessly), Size, Stroke width and Colour, with Replay
// and Reset at the top.
import { fitConfig, type IconConfig, type IconTuning, type Loop, type Range, type Trigger, TRIGGERS } from "@/lib/config";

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

/** The Loop dial's options: Off, On (repeats while triggered), Infinite (never stops on its own). */
export const LOOP_OPTIONS = [
  { value: "off", label: "Off" },
  { value: "on", label: "On" },
  { value: "infinite", label: "Infinite" },
] as const;

type LoopOption = (typeof LOOP_OPTIONS)[number]["value"];

const loopToPanel = (loop: Loop): LoopOption => (loop === "infinite" ? "infinite" : loop ? "on" : "off");

/** A Loop dial value as the config's Loop; anything else is undefined (fitConfig keeps the default). */
const loopFromPanel = (value: string | undefined): Loop | undefined =>
  value === "infinite" ? "infinite" : value === "on" ? true : value === "off" ? false : undefined;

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
    duration: slider(defaults.duration, ranges.duration),
    ...(dials.intensity && { intensity: slider(defaults.intensity, ranges.intensity) }),
    ...(dials.loop && { loop: { type: "select" as const, options: [...LOOP_OPTIONS], default: loopToPanel(defaults.loop) } }),
    size: slider(defaults.size, ranges.size),
    strokeWidth: slider(defaults.strokeWidth, ranges.strokeWidth),
    Colour: colourToPanel(defaults.color).controls,
  };
}

export type PanelValues = {
  trigger?: string;
  duration?: number;
  intensity?: number;
  loop?: string;
  size?: number;
  strokeWidth?: number;
  Colour?: { useCustomColor: boolean; color: string };
};

/**
 * The config the panel shows. Dials the icon doesn't have keep its defaults,
 * and every number is clamped into the icon's range.
 */
export function configFromPanel({ Colour, loop, ...values }: PanelValues, tuning: IconTuning): IconConfig {
  return fitConfig({ ...values, loop: loopFromPanel(loop), color: Colour && colourFromPanel(Colour) }, tuning);
}

/** The inverse of configFromPanel: values to hand DialKit's `setValues`. */
export function panelValues(config: IconConfig, { dials }: IconTuning) {
  return {
    trigger: config.trigger,
    duration: config.duration,
    ...(dials.intensity && { intensity: config.intensity }),
    ...(dials.loop && { loop: loopToPanel(config.loop) }),
    size: config.size,
    strokeWidth: config.strokeWidth,
    Colour: colourToPanel(config.color).values,
  };
}
