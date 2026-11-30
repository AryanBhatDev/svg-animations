// The editor's DialKit panel: maps the animation config to DialKit controls
// and DialKit's returned values back to the config: the trigger select, the
// Style folder, one folder per layer (up to three) and an Add layer action.
import {
  type AnimatedIconConfig,
  type AnimationLayer,
  defaultConfig,
  defaultLayer,
  type Ease,
  type IconStyle,
  type LayerTransition,
  type Preset,
  RANGES,
  type Range,
  type Trigger,
} from "@/lib/config";

type Slider = [number, number, number, number];

/**
 * A DialKit slider over one of the config's shared RANGES. The URL state fits
 * parsed values into the same ranges, so a link opens exactly as it was shared.
 */
const slider = (value: number, { min, max, step }: Required<Range>): Slider => [value, min, max, step];

/** The swatch shown while "Use Custom Color" is off, until one is picked. */
const FALLBACK_SWATCH = "#10b981";

/**
 * DialKit treats only real colour strings as colour controls (`currentColor`
 * would become a text field), so the colour is a "Use Custom Color" toggle
 * beside a swatch: on uses the swatch, off uses `currentColor`.
 * Both tabs map a config colour to that pair, and back, through these.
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

export function panelConfig(style: IconStyle) {
  return {
    Style: {
      size: slider(style.size, RANGES.size),
      strokeWidth: slider(style.strokeWidth, RANGES.strokeWidth),
      absoluteStrokeWidth: style.absoluteStrokeWidth,
      ...colourToPanel(style.color).controls,
    },
  };
}

export type PanelValues = {
  Style: {
    size: number;
    strokeWidth: number;
    absoluteStrokeWidth: boolean;
    useCustomColor: boolean;
    color: string;
  };
};

export function styleFromPanel({ Style }: PanelValues): IconStyle {
  return {
    size: Style.size,
    strokeWidth: Style.strokeWidth,
    absoluteStrokeWidth: Style.absoluteStrokeWidth,
    color: colourFromPanel(Style),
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
  return {
    trigger,
    Style: {
      size: style.size,
      strokeWidth: style.strokeWidth,
      absoluteStrokeWidth: style.absoluteStrokeWidth,
      ...colourToPanel(style.color).values,
    },
    ...Object.fromEntries(layers.map((layer, index) => [layerKey(index), layerPanelValues(layer, index)])),
  };
}

// ---------------------------------------------------------------------------
// The layer folders, "Layer 1" to "Layer 3". DialKit has no conditional
// controls, so the folders are rebuilt from the layers' current values:
// stagger only when targeting parts, a repeat count unless repeating forever,
// a repeat delay only when repeating, a start rule from the second layer on,
// Reset layer always, Remove only while there is more than one layer, Add
// layer only below three.
// Rebuild them (call `layerFolders` again) whenever `layersLayout` changes.
// Spring vs tween needs no rebuild: DialKit's transition control switches
// between Easing (tween), Time (spring) and Physics itself, showing only the
// chosen type's fields, and its returned value says which one it is.

/** The most layers a config can stack (the URL state enforces it too). */
export const MAX_LAYERS = 3;

/** The layer Add layer appends: a pop once the layer before it finishes. */
export const NEW_LAYER: AnimationLayer = { ...defaultLayer, preset: "pop", target: "whole", stagger: 0, start: "after" };

/** The panel path of a layer's folder. */
export const layerKey = (index: number) => `Layer ${index + 1}`;

const ADD_LAYER = "addLayer";
const REPLAY = "replay";
const RESET = "reset";

/** The Replay action, spread at the top of the panel (the playground has a Replay button too). */
export const REPLAY_ACTION = { [REPLAY]: { type: "action" as const, label: "Replay" } };

/** Reset to default, spread at the top of the panel beside Replay (the playground has one too). */
export const RESET_ACTION = { [RESET]: { type: "action" as const, label: "Reset to default" } };

export type PanelAction =
  | { type: "replay" }
  | { type: "reset" }
  | { type: "add" }
  | { type: "remove"; index: number }
  | { type: "reset-layer"; index: number };

/** What a DialKit action path asks for: replay, reset, add a layer, or remove or reset one by index. */
export function panelAction(path: string): PanelAction | undefined {
  if (path === REPLAY) return { type: "replay" };
  if (path === RESET) return { type: "reset" };
  if (path === ADD_LAYER) return { type: "add" };
  const match = /^Layer (\d)\.(remove|reset)$/.exec(path);
  if (!match) return undefined;
  const index = Number(match[1]) - 1;
  return match[2] === "remove" ? { type: "remove", index } : { type: "reset-layer", index };
}

/**
 * A layer's defaults: the default config's layer for the first, what Add
 * layer appends for the rest.
 */
export const layerDefault = (index: number): AnimationLayer => defaultConfig.layers[index] ?? NEW_LAYER;

/** The config after a panel action that changes it (every action but Replay). */
export function applyPanelAction(
  config: AnimatedIconConfig,
  action: Exclude<PanelAction, { type: "replay" }>,
): AnimatedIconConfig {
  switch (action.type) {
    case "reset":
      return defaultConfig;
    case "add":
      return { ...config, layers: [...config.layers, NEW_LAYER].slice(0, MAX_LAYERS) };
    case "remove": {
      const layers = config.layers.filter((_, index) => index !== action.index);
      return layers.length ? { ...config, layers } : config;
    }
    case "reset-layer":
      return {
        ...config,
        layers: config.layers.map((layer, index) => (index === action.index ? layerDefault(index) : layer)),
      };
  }
}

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

const STARTS: { value: AnimationLayer["start"]; label: string }[] = [
  { value: "after", label: "After previous" },
  { value: "together", label: "With previous" },
];

const TARGETS: { value: AnimationLayer["target"]; label: string }[] = [
  { value: "whole", label: "Whole icon" },
  { value: "parts", label: "All parts" },
];

/** DialKit's transition values: easing, a time-based spring, or a physics spring. */
type DialTransition =
  | { type: "easing"; duration: number; ease: Ease }
  | {
      type: "spring";
      visualDuration?: number;
      bounce?: number;
      stiffness?: number;
      damping?: number;
      mass?: number;
    };

/** One folder per layer, with the layers' values as defaults, and Add layer below three. */
export function layerFolders(layers: AnimationLayer[]) {
  return {
    ...Object.fromEntries(layers.map((layer, index) => [layerKey(index), layerFolder(layer, index, layers.length)])),
    ...(layers.length < MAX_LAYERS && { [ADD_LAYER]: { type: "action" as const, label: "Add layer" } }),
  };
}

function layerFolder(layer: AnimationLayer, index: number, count: number) {
  const forever = layer.repeat === Infinity;
  return {
    ...(index > 0 && { start: { type: "select" as const, options: STARTS, default: layer.start } }),
    preset: { type: "select" as const, options: PRESETS, default: layer.preset },
    target: { type: "select" as const, options: TARGETS, default: layer.target },
    ...(layer.target === "parts" && { stagger: slider(layer.stagger, RANGES.stagger) }),
    timing: dialTransition(layer.transition),
    delay: slider(layer.delay, RANGES.delay),
    repeatForever: forever,
    ...(!forever && { repeat: slider(layer.repeat, RANGES.repeat) }),
    ...(layer.repeat > 0 && { repeatDelay: slider(layer.repeatDelay, RANGES.repeatDelay) }),
    [RESET]: { type: "action" as const, label: `Reset layer ${index + 1}` },
    ...(count > 1 && { remove: { type: "action" as const, label: `Remove layer ${index + 1}` } }),
  };
}

/** Which controls the layer folders show; rebuild them when it changes. */
export function layersLayout(layers: AnimationLayer[]): string {
  return layers
    .map((layer) => [layer.target === "parts", layer.repeat === Infinity, layer.repeat > 0].join())
    .join("|");
}

/** Reads every layer back from its folder (see `layerFromPanel`). */
export function layersFromPanel(values: Record<string, unknown>, previous: AnimationLayer[]): AnimationLayer[] {
  return previous.map((layer, index) =>
    layerFromPanel(values[layerKey(index)] as Partial<LayerPanelValues> | undefined, layer),
  );
}

export type LayerPanelValues = {
  start?: string;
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
function layerFromPanel(
  values: Partial<LayerPanelValues> | undefined,
  previous: AnimationLayer,
): AnimationLayer {
  const v = values ?? {};
  const forever = v.repeatForever ?? previous.repeat === Infinity;
  const count = v.repeat ?? (previous.repeat === Infinity ? 0 : previous.repeat);
  return {
    ...previous,
    start: STARTS.find((option) => option.value === v.start)?.value ?? previous.start,
    preset: PRESETS.find((option) => option.value === v.preset)?.value ?? previous.preset,
    target: TARGETS.find((option) => option.value === v.target)?.value ?? previous.target,
    stagger: v.stagger ?? previous.stagger,
    transition: v.timing ? layerTransition(v.timing, previous.transition) : previous.transition,
    delay: v.delay ?? previous.delay,
    repeat: forever ? Infinity : count,
    repeatDelay: v.repeatDelay ?? previous.repeatDelay,
  };
}

/** The folder's values for `setValues`, only for controls `layerFolder` shows. */
function layerPanelValues(layer: AnimationLayer, index: number): LayerPanelValues {
  const forever = layer.repeat === Infinity;
  return {
    ...(index > 0 && { start: layer.start }),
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

// ---------------------------------------------------------------------------
// The Custom tab: the icon's fixed choreography, so only trigger, speed,
// intensity, loop and colour. No layers, no size or stroke.

/** The Custom tab's controls, at a Custom config's values (every icon's Custom tuning starts the same). */
export function customPanelConfig(config: AnimatedIconConfig) {
  const custom = config.custom!;
  return {
    ...REPLAY_ACTION,
    ...RESET_ACTION,
    trigger: triggerControl(config.trigger),
    speed: slider(custom.speed, RANGES.speed),
    intensity: slider(custom.intensity, RANGES.intensity),
    loop: custom.loop,
    Colour: colourToPanel(config.style.color).controls,
  };
}

export type CustomPanelValues = {
  trigger: Trigger;
  speed: number;
  intensity: number;
  loop: boolean;
  Colour: { useCustomColor: boolean; color: string };
};

/** The Custom tab's config: the icon's Custom default with the panel's tuning. */
export function customFromPanel(values: CustomPanelValues, customDefault: AnimatedIconConfig): AnimatedIconConfig {
  return {
    ...customDefault,
    trigger: triggerFromPanel(values.trigger),
    style: {
      ...customDefault.style,
      color: colourFromPanel(values.Colour),
    },
    custom: { ...customDefault.custom!, speed: values.speed, intensity: values.intensity, loop: values.loop },
  };
}

/** The inverse of customFromPanel: values to hand DialKit's `setValues`. */
export function customPanelValues({ trigger, style, custom }: AnimatedIconConfig) {
  return {
    trigger,
    speed: custom!.speed,
    intensity: custom!.intensity,
    loop: custom!.loop,
    Colour: colourToPanel(style.color).values,
  };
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
