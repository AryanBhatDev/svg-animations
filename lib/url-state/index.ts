// URL state: an icon's tuned config as query params, so a tuned icon is a
// shareable link. Params:
// - `trigger`
// - `loop`: `0` Off, `1` On, `infinite`, or a count (`3`)
// - `duration`: seconds per cycle (`0.8`)
// - `ease`: a curve `x1,y1,x2,y2` (`0.4,0,0.2,1`), a spring `spring:<bounce>`
//   (`spring:0.3`) or a physical spring `physics:<stiffness>,<damping>,<mass>`
//   (`physics:300,20,1`); left out, the icon's authored easing
// - `delay`, `repeatDelay`: seconds
// - `intensity`, `size`, `stroke` (stroke width), `absolute=1` (absolute stroke width)
// - `color`: hex without `#`, or `currentColor`
// A param equal to the icon's own default is left out, so an untuned icon has
// an empty query. Parsing never throws: bad values fall back to the default,
// out-of-range ones clamp to the nearest valid, and unknown params (the old
// `speed` among them) are ignored.
import { type Easing, fitConfig, type IconConfig, type IconTuning } from "@/lib/config";

/**
 * The editor route for an icon: `/icons/<name>`, plus a query string as is
 * (with or without its `?`). The one place editor links are built.
 */
export function editorHref(name: string, query = ""): string {
  const search = query.replace(/^\?/, "");
  return `/icons/${name}${search && `?${search}`}`;
}

/** Loop in a link: Off `0`, On `1` (as links have always written it), Infinite `infinite`, a count as its number. */
const encodeLoop = (loop: IconConfig["loop"]) =>
  loop === "infinite" ? "infinite" : typeof loop === "number" ? String(loop) : loop ? "1" : "0";

function parseLoop(raw: string | null): unknown {
  if (raw === null) return undefined;
  if (raw === "infinite") return "infinite";
  if (raw === "0") return false;
  if (raw === "1") return true;
  return number(raw);
}

const encodeColor = (color: string) => (color.startsWith("#") ? color.slice(1) : color);

/** An easing in a link: `authored` (left out by default), `x1,y1,x2,y2`, `spring:<bounce>` or `physics:<stiffness>,<damping>,<mass>`. */
export function encodeEasing(easing: Easing): string {
  if (easing === "authored") return "authored";
  if (Array.isArray(easing)) return easing.join(",");
  if (easing.type === "spring") return `spring:${easing.bounce}`;
  return `physics:${easing.stiffness},${easing.damping},${easing.mass}`;
}

/** An easing from a link, as candidate values (fitConfig checks and clamps them); undefined when unreadable. */
export function parseEasing(raw: string | null): unknown {
  if (raw === null) return undefined;
  if (raw === "authored") return raw;
  const [kind, rest] = raw.includes(":") ? raw.split(":", 2) : ["curve", raw];
  const numbers = rest.split(",").map((part) => (part.trim() === "" ? NaN : Number(part)));
  if (numbers.some((n) => !Number.isFinite(n))) return undefined;
  if (kind === "curve" && numbers.length === 4) return numbers;
  if (kind === "spring" && numbers.length === 1) return { type: "spring", bounce: numbers[0] };
  if (kind === "physics" && numbers.length === 3) {
    const [stiffness, damping, mass] = numbers;
    return { type: "physics", stiffness, damping, mass };
  }
  return undefined;
}

/** Serialises a config to a query string (no leading `?`), leaving out every value at the icon's default. */
export function configToSearchParams(config: IconConfig, { defaults }: Pick<IconTuning, "defaults">): string {
  const params = new URLSearchParams();
  const set = (key: string, value: string, fallback: string) => {
    if (value !== fallback) params.set(key, value);
  };
  set("trigger", config.trigger, defaults.trigger);
  set("loop", encodeLoop(config.loop), encodeLoop(defaults.loop));
  set("duration", String(config.duration), String(defaults.duration));
  set("ease", encodeEasing(config.easing), encodeEasing(defaults.easing));
  set("delay", String(config.delay), String(defaults.delay));
  set("repeatDelay", String(config.repeatDelay), String(defaults.repeatDelay));
  set("intensity", String(config.intensity), String(defaults.intensity));
  set("size", String(config.size), String(defaults.size));
  set("stroke", String(config.strokeWidth), String(defaults.strokeWidth));
  set("absolute", config.absoluteStrokeWidth ? "1" : "0", defaults.absoluteStrokeWidth ? "1" : "0");
  set("color", encodeColor(config.color), encodeColor(defaults.color));
  // Commas and colons are safe in a query: keep the easing readable.
  return params.toString().replace(/%2C/gi, ",").replace(/%3A/gi, ":");
}

const HEX = /^(?:[0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i;

/** A param as a number, when present (fitConfig rejects what isn't finite). */
const number = (raw: string | null) => (raw == null || raw.trim() === "" ? undefined : Number(raw));

function parseColor(raw: string | null) {
  if (raw === "currentColor") return raw;
  return raw !== null && HEX.test(raw) ? `#${raw.toLowerCase()}` : undefined;
}

const parseFlag = (raw: string | null) => (raw === "1" ? true : raw === "0" ? false : undefined);

/**
 * Parses an icon's config from query params, over its defaults. Never throws:
 * unknown params are ignored, bad values fall back to the default, numbers
 * are clamped and snapped to the icon's ranges, a custom easing is held to
 * the icon's safe overshoot, and dials the icon doesn't show (Intensity,
 * Loop, Repeat delay) stay at its defaults (see fitConfig).
 */
export function configFromSearchParams(params: URLSearchParams, tuning: IconTuning): IconConfig {
  return fitConfig(
    {
      trigger: params.get("trigger"),
      loop: parseLoop(params.get("loop")),
      duration: number(params.get("duration")),
      easing: parseEasing(params.get("ease")),
      delay: number(params.get("delay")),
      repeatDelay: number(params.get("repeatDelay")),
      intensity: number(params.get("intensity")),
      size: number(params.get("size")),
      strokeWidth: number(params.get("stroke")),
      absoluteStrokeWidth: parseFlag(params.get("absolute")),
      color: parseColor(params.get("color")),
    },
    tuning,
  );
}
