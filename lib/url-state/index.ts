// URL state: the editor's animation config as query params, so a tuned
// animation is a shareable link. An icon opens on its Custom animation: no
// params at all, or Custom's own (`trigger`, `color`, `speed`, `intensity`,
// `loop`). Normal is `mode=normal` or any of its own params (`size`, `stroke`,
// `abs`, one `layer` per layer), so links from before Custom open in Normal
// as they were. Values equal to the default are omitted. Parsing is lossless
// for valid configs and never throws.
import {
  type AnimatedIconConfig,
  type AnimationLayer,
  defaultConfig,
  defaultLayer,
  fitToRange,
  type LayerTransition,
  type Preset,
  RANGES,
  type Range,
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

/**
 * The editor route for an icon: `/icons/<name>`, plus the query that
 * reproduces a config, or a query string as is (with or without its `?`).
 */
export function editorHref(name: string, state?: AnimatedIconConfig | string): string {
  const query = typeof state === "object" ? configToSearchParams(state) : (state ?? "").replace(/^\?/, "");
  return `/icons/${name}${query && `?${query}`}`;
}

/** The editor's two tabs: the icon's own Custom animation, or Normal (presets and layers). */
export type EditorMode = "custom" | "normal";

/** Params only Normal has: a link carrying any of them opens in Normal. */
const NORMAL_PARAMS = ["layer", "size", "stroke", "abs"];

/** Which tab a link opens: Normal for `mode=normal` or Normal's own params, otherwise Custom. */
export function modeFromSearchParams(params: URLSearchParams): EditorMode {
  return params.get("mode") === "normal" || NORMAL_PARAMS.some((key) => params.has(key)) ? "normal" : "custom";
}

/**
 * Serialises a config to a query string (no leading `?`). An untuned Custom
 * animation is "", the Normal default is "mode=normal".
 */
export function configToSearchParams(config: AnimatedIconConfig): string {
  const params = new URLSearchParams();
  const set = (key: string, value: string, fallback: string) => {
    if (value !== fallback) params.set(key, value);
  };
  const { style, custom } = config;
  const d = defaultConfig.style;
  if (custom) {
    set("trigger", config.trigger, defaultConfig.trigger);
    set("color", encodeColor(style.color), encodeColor(d.color));
    set("speed", num(custom.speed), "1");
    set("intensity", num(custom.intensity), "1");
    set("loop", custom.loop ? "1" : "0", "0");
    return params.toString();
  }
  set("trigger", config.trigger, defaultConfig.trigger);
  set("size", String(style.size), String(d.size));
  set("stroke", String(style.strokeWidth), String(d.strokeWidth));
  set("abs", style.absoluteStrokeWidth ? "1" : "0", d.absoluteStrokeWidth ? "1" : "0");
  set("color", encodeColor(style.color), encodeColor(d.color));
  const layers = config.layers.map(encodeLayer);
  if (layers.join() !== defaultConfig.layers.map(encodeLayer).join()) {
    for (const layer of layers) params.append("layer", layer);
  }
  // Say it's Normal unless Normal's own params already do.
  if (modeFromSearchParams(params) === "custom") return new URLSearchParams([["mode", "normal"], ...params]).toString();
  return params.toString();
}

const PRESETS: readonly Preset[] = [
  "draw", "rotate", "pop", "bounce", "shake", "wiggle", "float", "pulse", "fade",
];
const TARGETS: readonly AnimationLayer["target"][] = ["whole", "parts"];
const STARTS: readonly AnimationLayer["start"][] = ["together", "after"];
const MAX_LAYERS = 3;
const HEX = /^(?:[0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i;

const oneOf = <T extends string>(options: readonly T[], raw: string | null | undefined, fallback: T) =>
  options.find((o) => o === raw) ?? fallback;

/** A finite number fitted into its range (see `fitToRange`), or the fallback when unparseable. */
function parseNum(raw: string | null | undefined, range: Range, fallback: number) {
  if (raw == null || raw.trim() === "") return fallback;
  const n = Number(raw);
  return Number.isFinite(n) ? fitToRange(n, range) : fallback;
}

function parseRepeat(raw: string | undefined, fallback: number) {
  if (raw === "inf") return Infinity;
  return parseNum(raw, RANGES.repeat, fallback);
}

function decodeTransition([type, ...f]: string[], fallback: LayerTransition): LayerTransition {
  const nums = (n: number) => f.length >= n && f.slice(0, n).every((x) => Number.isFinite(Number(x)) && x !== "");
  if (type === "s" && nums(2)) {
    return {
      type: "spring",
      bounce: parseNum(f[0], RANGES.bounce, 0),
      visualDuration: parseNum(f[1], RANGES.visualDuration, 0),
    };
  }
  if (type === "t" && nums(5)) {
    return {
      type: "tween",
      duration: parseNum(f[0], RANGES.duration, 0),
      ease: [
        parseNum(f[1], RANGES.easeX, 0),
        parseNum(f[2], RANGES.easeY, 0),
        parseNum(f[3], RANGES.easeX, 0),
        parseNum(f[4], RANGES.easeY, 0),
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
    stagger: parseNum(stagger, RANGES.stagger, d.stagger),
    start: oneOf(STARTS, start, d.start),
    transition: decodeTransition(transition, d.transition),
    delay: parseNum(delay, RANGES.delay, d.delay),
    repeat: parseRepeat(repeat, d.repeat),
    repeatDelay: parseNum(repeatDelay, RANGES.repeatDelay, d.repeatDelay),
  };
}

function decodeColor(raw: string | null, fallback: string) {
  if (raw === "currentColor") return raw;
  return raw !== null && HEX.test(raw) ? `#${raw}` : fallback;
}

/**
 * Parses editor state from query params. Given the icon's Custom default
 * (lib/custom), a link that opens in Custom (see modeFromSearchParams) is
 * that default with the link's tuning; anything else, or with no Custom
 * default given, is a Normal config.
 *
 * Never throws: unknown params are ignored, malformed or outdated values fall
 * back to the defaults, numbers are fitted into the config's RANGES (the
 * editor panel's) and only the first three layers are kept.
 */
export function configFromSearchParams(params: URLSearchParams, customDefault?: AnimatedIconConfig): AnimatedIconConfig {
  if (customDefault?.custom && modeFromSearchParams(params) === "custom") {
    const { custom, style } = customDefault;
    return {
      ...customDefault,
      trigger: oneOf(TRIGGERS, params.get("trigger"), customDefault.trigger),
      style: { ...style, color: decodeColor(params.get("color"), style.color) },
      custom: {
        ...custom,
        speed: parseNum(params.get("speed"), RANGES.speed, custom.speed),
        intensity: parseNum(params.get("intensity"), RANGES.intensity, custom.intensity),
        loop: params.get("loop") === "1" ? true : params.get("loop") === "0" ? false : custom.loop,
      },
    };
  }
  const d = defaultConfig.style;
  const abs = params.get("abs");
  const layers = params.getAll("layer").slice(0, MAX_LAYERS).map(decodeLayer);
  return {
    trigger: oneOf(TRIGGERS, params.get("trigger"), defaultConfig.trigger),
    style: {
      size: parseNum(params.get("size"), RANGES.size, d.size),
      strokeWidth: parseNum(params.get("stroke"), RANGES.strokeWidth, d.strokeWidth),
      absoluteStrokeWidth: abs === "1" ? true : abs === "0" ? false : d.absoluteStrokeWidth,
      color: decodeColor(params.get("color"), d.color),
    },
    layers: layers.length > 0 ? layers : defaultConfig.layers,
  };
}
