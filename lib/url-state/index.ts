// URL state: an icon's tuned config as query params, so a tuned icon is a
// shareable link. Params: `trigger`, `loop`, `speed`, `intensity`, `size`,
// `stroke` and `color` (hex without `#`, or `currentColor`). A param equal to
// the icon's own default is left out, so an untuned icon has an empty query.
// Parsing never throws.
import { clampToRange, type IconConfig, type IconTuning, type Range, TRIGGERS } from "@/lib/config";

/**
 * The editor route for an icon: `/icons/<name>`, plus a query string as is
 * (with or without its `?`). The one place editor links are built.
 */
export function editorHref(name: string, query = ""): string {
  const search = query.replace(/^\?/, "");
  return `/icons/${name}${search && `?${search}`}`;
}

const encodeColor = (color: string) => (color.startsWith("#") ? color.slice(1) : color);

/** Serialises a config to a query string (no leading `?`), leaving out every value at the icon's default. */
export function configToSearchParams(config: IconConfig, { defaults }: Pick<IconTuning, "defaults">): string {
  const params = new URLSearchParams();
  const set = (key: string, value: string, fallback: string) => {
    if (value !== fallback) params.set(key, value);
  };
  set("trigger", config.trigger, defaults.trigger);
  set("loop", config.loop ? "1" : "0", defaults.loop ? "1" : "0");
  set("speed", String(config.speed), String(defaults.speed));
  set("intensity", String(config.intensity), String(defaults.intensity));
  set("size", String(config.size), String(defaults.size));
  set("stroke", String(config.strokeWidth), String(defaults.strokeWidth));
  set("color", encodeColor(config.color), encodeColor(defaults.color));
  return params.toString();
}

const HEX = /^(?:[0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i;

/** A finite number clamped and snapped into its range, or the fallback when unparseable. */
function parseNum(raw: string | null, range: Range, fallback: number) {
  if (raw == null || raw.trim() === "") return fallback;
  const n = Number(raw);
  return Number.isFinite(n) ? clampToRange(n, range) : fallback;
}

function parseColor(raw: string | null, fallback: string) {
  if (raw === "currentColor") return raw;
  return raw !== null && HEX.test(raw) ? `#${raw.toLowerCase()}` : fallback;
}

/**
 * Parses an icon's config from query params, over its defaults. Never throws:
 * unknown params are ignored, bad values fall back to the default, numbers
 * are clamped and snapped to the icon's ranges, and dials the icon doesn't
 * show (Intensity, Loop) stay at its defaults.
 */
export function configFromSearchParams(params: URLSearchParams, { defaults, ranges, dials }: IconTuning): IconConfig {
  const loop = params.get("loop");
  return {
    trigger: TRIGGERS.find((trigger) => trigger === params.get("trigger")) ?? defaults.trigger,
    loop: dials.loop && (loop === "1" || loop === "0") ? loop === "1" : defaults.loop,
    speed: parseNum(params.get("speed"), ranges.speed, defaults.speed),
    intensity: dials.intensity ? parseNum(params.get("intensity"), ranges.intensity, defaults.intensity) : defaults.intensity,
    size: parseNum(params.get("size"), ranges.size, defaults.size),
    strokeWidth: parseNum(params.get("stroke"), ranges.strokeWidth, defaults.strokeWidth),
    color: parseColor(params.get("color"), defaults.color),
  };
}
