// The editor's DialKit panel: maps the animation config to DialKit controls
// and DialKit's returned values back to the config. The trigger select, the
// Style folder and one layer folder; stacked layers and add-layer arrive later.
import type { AnimationLayer, IconStyle, LayerTransition, Preset, Trigger } from "@/lib/config";

/** The swatch shown when the colour is `currentColor`, until one is picked. */
const FALLBACK_SWATCH = "#10b981";

/**
 * DialKit treats only real colour strings as colour controls (`currentColor`
 * would become a text field), so `currentColor` is a toggle beside a swatch.
 */
export function panelConfig(style: IconStyle) {
  const custom = style.color !== "currentColor";
  return {
    Style: {
      size: [style.size, 8, 256, 1] as [number, number, number, number],
      strokeWidth: [style.strokeWidth, 0.25, 4, 0.25] as [number, number, number, number],
      absoluteStrokeWidth: style.absoluteStrokeWidth,
      useCurrentColor: !custom,
      color: custom ? style.color : FALLBACK_SWATCH,
    },
  };
}

export type PanelValues = {
  Style: {
    size: number;
    strokeWidth: number;
    absoluteStrokeWidth: boolean;
    useCurrentColor: boolean;
    color: string;
  };
};

export function styleFromPanel({ Style }: PanelValues): IconStyle {
  return {
    size: Style.size,
    strokeWidth: Style.strokeWidth,
    absoluteStrokeWidth: Style.absoluteStrokeWidth,
    color: Style.useCurrentColor ? "currentColor" : Style.color,
  };
}

/** Every trigger, in the order the panel lists them. */
export const TRIGGERS: { value: Trigger; label: string }[] = [
  { value: "hover", label: "Hover" },
  { value: "click", label: "Click" },
  { value: "loop", label: "Loop" },
  { value: "in-view", label: "In view" },
  { value: "mount", label: "Mount" },
  { value: "manual", label: "Manual" },
];

/** The component-level trigger: a select at the top of the panel, above the folders. */
export function triggerControl(trigger: Trigger) {
  return { type: "select" as const, options: TRIGGERS, default: trigger };
}

export function triggerFromPanel(value: string): Trigger {
  return TRIGGERS.find((option) => option.value === value)?.value ?? "hover";
}

/** The inverse of the panel read-back: values to hand DialKit's `setValues`. */
export function panelValues({
  trigger,
  style,
  layers,
}: {
  trigger: Trigger;
  style: IconStyle;
  layers: AnimationLayer[];
}) {
  const custom = style.color !== "currentColor";
  return {
    trigger,
    Style: {
      size: style.size,
      strokeWidth: style.strokeWidth,
      absoluteStrokeWidth: style.absoluteStrokeWidth,
      useCurrentColor: !custom,
      ...(custom && { color: style.color }),
    },
    Layer: layerPanelValues(layers[0]),
  };
}

// ---------------------------------------------------------------------------
// The layer folder. DialKit has no conditional controls, so the folder is
// rebuilt from the layer's current values: stagger only when targeting parts,
// a repeat count unless repeating forever, a repeat delay only when repeating.
// Rebuild it (call `layerFolder` again) whenever `layerLayout` changes.
// Spring vs tween needs no rebuild: DialKit's transition control switches
// between Easing (tween), Time (spring) and Physics itself, showing only the
// chosen type's fields, and its returned value says which one it is.

/** Every preset, in the order the panel lists them. */
export const PRESETS: { value: Preset; label: string }[] = [
  { value: "draw", label: "Draw" },
  { value: "fade", label: "Fade in" },
  { value: "rotate", label: "Rotate" },
  { value: "pop", label: "Pop" },
  { value: "bounce", label: "Bounce" },
  { value: "shake", label: "Shake" },
  { value: "wiggle", label: "Wiggle" },
  { value: "float", label: "Float" },
  { value: "pulse", label: "Pulse" },
];

const TARGETS: { value: AnimationLayer["target"]; label: string }[] = [
  { value: "whole", label: "Whole icon" },
  { value: "parts", label: "All parts" },
];

type Slider = [number, number, number, number];

/** DialKit's transition values: easing, a time-based spring, or a physics spring. */
type DialTransition =
  | { type: "easing"; duration: number; ease: [number, number, number, number] }
  | {
      type: "spring";
      visualDuration?: number;
      bounce?: number;
      stiffness?: number;
      damping?: number;
      mass?: number;
    };

/** The layer folder's controls, with the layer's values as defaults. */
export function layerFolder(layer: AnimationLayer) {
  const forever = layer.repeat === Infinity;
  return {
    Layer: {
      preset: { type: "select" as const, options: PRESETS, default: layer.preset },
      target: { type: "select" as const, options: TARGETS, default: layer.target },
      ...(layer.target === "parts" && { stagger: [layer.stagger, 0, 1, 0.01] as Slider }),
      timing: dialTransition(layer.transition),
      delay: [layer.delay, 0, 5, 0.05] as Slider,
      repeatForever: forever,
      ...(!forever && { repeat: [layer.repeat, 0, 10, 1] as Slider }),
      ...(layer.repeat > 0 && { repeatDelay: [layer.repeatDelay, 0, 5, 0.05] as Slider }),
    },
  };
}

/** Which controls the layer folder shows; rebuild the folder when it changes. */
export function layerLayout(layer: AnimationLayer): string {
  return [layer.target === "parts", layer.repeat === Infinity, layer.repeat > 0].join();
}

export type LayerPanelValues = {
  preset: string;
  target: string;
  stagger?: number;
  timing: DialTransition;
  delay: number;
  repeatForever: boolean;
  repeat?: number;
  repeatDelay?: number;
};

/**
 * Reads the layer back from the folder. Controls the folder is not showing
 * (or has not registered yet, right after a rebuild) keep `previous`'s values.
 */
export function layerFromPanel(
  values: Partial<LayerPanelValues> | undefined,
  previous: AnimationLayer,
): AnimationLayer {
  const v = values ?? {};
  const forever = v.repeatForever ?? previous.repeat === Infinity;
  const count = v.repeat ?? (previous.repeat === Infinity ? 0 : previous.repeat);
  return {
    ...previous,
    preset: PRESETS.find((option) => option.value === v.preset)?.value ?? previous.preset,
    target: TARGETS.find((option) => option.value === v.target)?.value ?? previous.target,
    stagger: v.stagger ?? previous.stagger,
    transition: v.timing ? layerTransition(v.timing, previous.transition) : previous.transition,
    delay: v.delay ?? previous.delay,
    repeat: forever ? Infinity : count,
    repeatDelay: v.repeatDelay ?? previous.repeatDelay,
  };
}

/** The folder's values for `setValues`, only for controls `layerFolder(layer)` shows. */
function layerPanelValues(layer: AnimationLayer): LayerPanelValues {
  const forever = layer.repeat === Infinity;
  return {
    preset: layer.preset,
    target: layer.target,
    ...(layer.target === "parts" && { stagger: layer.stagger }),
    timing: dialTransition(layer.transition),
    delay: layer.delay,
    repeatForever: forever,
    ...(!forever && { repeat: layer.repeat }),
    ...(layer.repeat > 0 && { repeatDelay: layer.repeatDelay }),
  };
}

function dialTransition(transition: LayerTransition): DialTransition {
  return transition.type === "spring"
    ? { type: "spring", visualDuration: transition.visualDuration, bounce: transition.bounce }
    : { type: "easing", duration: transition.duration, ease: transition.ease };
}

const round = (n: number) => Math.round(n * 1000) / 1000;

function layerTransition(value: DialTransition, previous: LayerTransition): LayerTransition {
  if (value.type === "easing") return { type: "tween", duration: value.duration, ease: value.ease };
  if (value.visualDuration !== undefined) {
    return { type: "spring", bounce: value.bounce ?? 0, visualDuration: value.visualDuration };
  }
  if (value.stiffness === undefined) return previous;
  // Physics mode: the same spring expressed as Motion's bounce and visual
  // duration (the inverse of how Motion derives stiffness and damping).
  const mass = value.mass ?? 1;
  const frequency = Math.sqrt(value.stiffness / mass);
  const dampingRatio = (value.damping ?? 10) / (2 * Math.sqrt(value.stiffness * mass));
  return {
    type: "spring",
    bounce: round(Math.min(1, Math.max(0, 1 - dampingRatio))),
    visualDuration: round((2 * Math.PI) / (1.2 * frequency)),
  };
}
