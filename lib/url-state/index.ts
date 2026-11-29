// URL state: the editor's animation config as query params, so a tuned
// animation is a shareable link. Readable keys (`trigger`, `size`, `stroke`,
// `abs`, `color`) plus one `layer` param per layer; values equal to the default
// are omitted. Parsing is lossless for valid configs and never throws.
import {
  type AnimatedIconConfig,
  type AnimationLayer,
  defaultConfig,
  defaultLayer,
  type LayerTransition,
  type Preset,
  type Trigger,
} from "@/lib/config";

const TRIGGERS: readonly Trigger[] = ["hover", "click", "loop", "in-view", "mount", "manual"];
const SEP = "_";

const encodeColor = (color: string) => (color.startsWith("#") ? color.slice(1) : color);
const num = (n: number) => (n === Infinity ? "inf" : String(n));

function encodeTransition(t: LayerTransition): string[] {
  return t.type === "spring"
    ? ["s", num(t.bounce), num(t.visualDuration)]
    : ["t", num(t.duration), ...t.ease.map(num)];
}

function encodeLayer(layer: AnimationLayer): string {
  return [
    layer.preset,
    layer.target,
    num(layer.stagger),
    layer.start,
    num(layer.delay),
    num(layer.repeat),
    num(layer.repeatDelay),
    ...encodeTransition(layer.transition),
  ].join(SEP);
}

/** Serialises a config to a query string (no leading `?`; "" for the default config). */
export function configToSearchParams(config: AnimatedIconConfig): string {
  const params = new URLSearchParams();
  const set = (key: string, value: string, fallback: string) => {
    if (value !== fallback) params.set(key, value);
  };
  const { style } = config;
  const d = defaultConfig.style;
  set("trigger", config.trigger, defaultConfig.trigger);
  set("size", String(style.size), String(d.size));
  set("stroke", String(style.strokeWidth), String(d.strokeWidth));
  set("abs", style.absoluteStrokeWidth ? "1" : "0", d.absoluteStrokeWidth ? "1" : "0");
  set("color", encodeColor(style.color), encodeColor(d.color));
  const layers = config.layers.map(encodeLayer);
  if (layers.join() !== defaultConfig.layers.map(encodeLayer).join()) {
    for (const layer of layers) params.append("layer", layer);
  }
  return params.toString();
}

/** Ranges a parsed value is clamped to. Panel controls should stay inside these. */
export const LIMITS = {
  size: [1, 512],
  strokeWidth: [0, 10],
  stagger: [0, 2],
  delay: [0, 30],
  repeat: [0, 1000], // or Infinity
  repeatDelay: [0, 30],
  bounce: [0, 1],
  visualDuration: [0.01, 30],
  duration: [0.01, 30],
  easeX: [0, 1],
  easeY: [-5, 5],
} as const satisfies Record<string, readonly [number, number]>;

const PRESETS: readonly Preset[] = [
  "draw", "rotate", "pop", "bounce", "shake", "wiggle", "float", "pulse", "fade",
];
const TARGETS: readonly AnimationLayer["target"][] = ["whole", "parts"];
const STARTS: readonly AnimationLayer["start"][] = ["together", "after"];
const MAX_LAYERS = 3;
const HEX = /^(?:[0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i;

const oneOf = <T extends string>(options: readonly T[], raw: string | null | undefined, fallback: T) =>
  options.find((o) => o === raw) ?? fallback;

/** A finite number clamped to `[min, max]`, or the fallback when unparseable. */
function parseNum(raw: string | null | undefined, [min, max]: readonly [number, number], fallback: number) {
  if (raw == null || raw.trim() === "") return fallback;
  const n = Number(raw);
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback;
}

function parseRepeat(raw: string | undefined, fallback: number) {
  if (raw === "inf") return Infinity;
  return Math.round(parseNum(raw, LIMITS.repeat, fallback));
}

function decodeTransition([type, ...f]: string[], fallback: LayerTransition): LayerTransition {
  const nums = (n: number) => f.length >= n && f.slice(0, n).every((x) => Number.isFinite(Number(x)) && x !== "");
  if (type === "s" && nums(2)) {
    return {
      type: "spring",
      bounce: parseNum(f[0], LIMITS.bounce, 0),
      visualDuration: parseNum(f[1], LIMITS.visualDuration, 0),
    };
  }
  if (type === "t" && nums(5)) {
    return {
      type: "tween",
      duration: parseNum(f[0], LIMITS.duration, 0),
      ease: [
        parseNum(f[1], LIMITS.easeX, 0),
        parseNum(f[2], LIMITS.easeY, 0),
        parseNum(f[3], LIMITS.easeX, 0),
        parseNum(f[4], LIMITS.easeY, 0),
      ],
    };
  }
  return fallback;
}

function decodeLayer(raw: string): AnimationLayer {
  const d = defaultLayer;
  const [preset, target, stagger, start, delay, repeat, repeatDelay, ...transition] = raw.split(SEP);
  return {
    preset: oneOf(PRESETS, preset, d.preset),
    target: oneOf(TARGETS, target, d.target),
    stagger: parseNum(stagger, LIMITS.stagger, d.stagger),
    start: oneOf(STARTS, start, d.start),
    transition: decodeTransition(transition, d.transition),
    delay: parseNum(delay, LIMITS.delay, d.delay),
    repeat: parseRepeat(repeat, d.repeat),
    repeatDelay: parseNum(repeatDelay, LIMITS.repeatDelay, d.repeatDelay),
  };
}

function decodeColor(raw: string | null, fallback: string) {
  if (raw === "currentColor") return raw;
  return raw !== null && HEX.test(raw) ? `#${raw}` : fallback;
}

/**
 * Parses editor state from query params. Never throws: unknown params are
 * ignored, malformed or outdated values fall back to the defaults, numbers are
 * clamped to LIMITS and only the first three layers are kept.
 */
export function configFromSearchParams(params: URLSearchParams): AnimatedIconConfig {
  const d = defaultConfig.style;
  const abs = params.get("abs");
  const layers = params.getAll("layer").slice(0, MAX_LAYERS).map(decodeLayer);
  return {
    trigger: oneOf(TRIGGERS, params.get("trigger"), defaultConfig.trigger),
    style: {
      size: parseNum(params.get("size"), LIMITS.size, d.size),
      strokeWidth: parseNum(params.get("stroke"), LIMITS.strokeWidth, d.strokeWidth),
      absoluteStrokeWidth: abs === "1" ? true : abs === "0" ? false : d.absoluteStrokeWidth,
      color: decodeColor(params.get("color"), d.color),
    },
    layers: layers.length > 0 ? layers : defaultConfig.layers,
  };
}
