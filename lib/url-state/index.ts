// URL state: an icon's tuned config as query params, so a tuned icon is a
// shareable link. Params: `trigger`, `loop`, `speed`, `intensity`, `size`,
// `stroke` and `color` (hex without `#`, or `currentColor`). A param equal to
// the icon's own default is left out, so an untuned icon has an empty query.
// Parsing never throws.
import { fitConfig, type IconConfig, type IconTuning } from "@/lib/config";

/**
 * The editor route for an icon: `/icons/<name>`, plus a query string as is
 * (with or without its `?`). The one place editor links are built.
 */
export function editorHref(name: string, query = ""): string {
  const search = query.replace(/^\?/, "");
  return `/icons/${name}${search && `?${search}`}`;
}

/** Loop in a link: Off `0`, On `1` (as links have always written it), Infinite `infinite`. */
const encodeLoop = (loop: IconConfig["loop"]) => (loop === "infinite" ? "infinite" : loop ? "1" : "0");
const LOOPS: Record<string, IconConfig["loop"]> = { "0": false, "1": true, infinite: "infinite" };

const encodeColor = (color: string) => (color.startsWith("#") ? color.slice(1) : color);

/** Serialises a config to a query string (no leading `?`), leaving out every value at the icon's default. */
export function configToSearchParams(config: IconConfig, { defaults }: Pick<IconTuning, "defaults">): string {
  const params = new URLSearchParams();
  const set = (key: string, value: string, fallback: string) => {
    if (value !== fallback) params.set(key, value);
  };
  set("trigger", config.trigger, defaults.trigger);
  set("loop", encodeLoop(config.loop), encodeLoop(defaults.loop));
  set("speed", String(config.speed), String(defaults.speed));
  set("intensity", String(config.intensity), String(defaults.intensity));
  set("size", String(config.size), String(defaults.size));
  set("stroke", String(config.strokeWidth), String(defaults.strokeWidth));
  set("color", encodeColor(config.color), encodeColor(defaults.color));
  return params.toString();
}

const HEX = /^(?:[0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i;

/** A param as a number, when present (fitConfig rejects what isn't finite). */
const number = (raw: string | null) => (raw == null || raw.trim() === "" ? undefined : Number(raw));

function parseColor(raw: string | null) {
  if (raw === "currentColor") return raw;
  return raw !== null && HEX.test(raw) ? `#${raw.toLowerCase()}` : undefined;
}

/**
 * Parses an icon's config from query params, over its defaults. Never throws:
 * unknown params are ignored, bad values fall back to the default, numbers
 * are clamped and snapped to the icon's ranges, and dials the icon doesn't
 * show (Intensity, Loop) stay at its defaults (see fitConfig).
 */
export function configFromSearchParams(params: URLSearchParams, tuning: IconTuning): IconConfig {
  const loop = params.get("loop");
  return fitConfig(
    {
      trigger: params.get("trigger"),
      loop: loop === null ? undefined : LOOPS[loop],
      speed: number(params.get("speed")),
      intensity: number(params.get("intensity")),
      size: number(params.get("size")),
      strokeWidth: number(params.get("stroke")),
      color: parseColor(params.get("color")),
    },
    tuning,
  );
}
