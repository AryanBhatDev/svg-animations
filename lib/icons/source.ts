// An icon's source: three files in icons/ (<name>.svg, <name>.json and
// <name>.motion.ts). This module parses the art and checks all three against
// the format. Two places run it: scripts/build-icons.mjs, which fails
// `icons:build` (before dev, build and test) on any problem, and the catalog,
// which reads every icon through readIcon. Its runtime imports are plain
// TypeScript modules (no React, no Motion), so Node runs it as it is.
import type { ArtNode, IconConfig, IconMotion, MotionTrack } from "@/lib/engine";
import { REST as RUNTIME_REST } from "@/lib/engine/runtime-constants.generated";
import { designedDuration, durationRange, fitEasing, isLoop, RANGES, TRIGGERS } from "@/lib/config";
import { shapePoints } from "./geometry";
import { overflow, safeOvershoot } from "./outline";

/** The fixed list of categories an icon may belong to. */
export const CATEGORIES = [
  "Arrows",
  "Interface",
  "Communication",
  "Files",
  "Media",
  "Commerce",
  "Finance",
  "Devices",
  "Weather",
  "Charts",
  "Security",
  "People",
  "Maps",
  "Time",
  "Development",
] as const;

export type Category = (typeof CATEGORIES)[number];

export type IconMetadata = {
  /** Kebab-case slug, unique, the same as the file names. */
  name: string;
  title: string;
  tags: string[];
  aliases: string[];
  categories: Category[];
  featured?: boolean;
};

/** Every metadata key, the one list the format check and readers go by. */
const METADATA_KEYS = Object.keys({
  name: true,
  title: true,
  tags: true,
  aliases: true,
  categories: true,
  featured: true,
} satisfies Record<keyof IconMetadata, true>) as (keyof IconMetadata)[];

/** Which dials an icon shows beyond Trigger, Duration, Easing, Delay, Size, Stroke width and Colour. */
export type IconDials = {
  /** Its motion scales: needs an intensity range wider than 1. */
  intensity: boolean;
  /** It loops (Off, On, Infinite or a count, with Repeat delay): needs a seamless motion. */
  loop: boolean;
};

/**
 * What an icon's <name>.motion.ts default-exports: the motion the runtime
 * plays, plus how the editor tunes it (the dials it supports and its own
 * defaults for any config field, where they differ from every icon's).
 */
export type IconMotionFile = IconMotion & { dials: IconDials; defaults?: Partial<IconConfig> };

/** An icon read from its source: metadata, art, the motion, and its dials and defaults. */
export type IconSource = IconMetadata & {
  art: ArtNode[];
  motion: IconMotion;
  dials: IconDials;
  defaults: Partial<IconConfig>;
};

/** The root `<svg>`'s attributes, exactly. */
const ROOT: Record<string, string> = {
  xmlns: "http://www.w3.org/2000/svg",
  width: "24",
  height: "24",
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  "stroke-width": "1.5",
  "stroke-linecap": "round",
  "stroke-linejoin": "round",
};

/** Each shape and the only attributes it may carry (its geometry). */
const SHAPES: Record<string, string[]> = {
  path: ["d"],
  circle: ["cx", "cy", "r"],
  ellipse: ["cx", "cy", "rx", "ry"],
  line: ["x1", "y1", "x2", "y2"],
  rect: ["x", "y", "width", "height", "rx", "ry"],
  polyline: ["points"],
  polygon: ["points"],
};

const NUMERIC = new Set(["cx", "cy", "r", "rx", "ry", "x", "y", "width", "height", "x1", "y1", "x2", "y2"]);
const KEBAB = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
/** The art's strokes stay this far inside the 24×24 box. */
const PADDING = 2;

type Element = { tag: string; attrs: Record<string, string>; children: Element[] };

/** Parses the small XML subset icon art is written in; throws on anything else. */
function parseXml(text: string): Element {
  const root: Element = { tag: "#root", attrs: {}, children: [] };
  const stack = [root];
  const token = /<(\/?)([a-zA-Z][\w:-]*)((?:\s+[\w:-]+="[^"]*")*)\s*(\/?)>|(\S)/g;
  let match: RegExpExecArray | null;
  while ((match = token.exec(text))) {
    const [, closing, tag, attrText, selfClosing, stray] = match;
    if (stray) throw new Error(`Unexpected content near "${text.slice(match.index, match.index + 20)}"`);
    if (closing) {
      if (stack.length < 2 || stack.at(-1)!.tag !== tag) throw new Error(`Unbalanced </${tag}>`);
      stack.pop();
      continue;
    }
    const attrs: Record<string, string> = {};
    for (const [, key, value] of attrText.matchAll(/([\w:-]+)="([^"]*)"/g)) attrs[key] = value;
    const element = { tag, attrs, children: [] };
    stack.at(-1)!.children.push(element);
    if (!selfClosing) stack.push(element);
  }
  if (stack.length !== 1) throw new Error(`Unclosed <${stack.at(-1)!.tag}>`);
  if (root.children.length !== 1 || root.children[0].tag !== "svg") throw new Error("The art must be one <svg>");
  return root.children[0];
}

function shapeNode({ tag, attrs }: Element): ArtNode {
  return [tag, Object.fromEntries(Object.entries(attrs).map(([k, v]) => [k, NUMERIC.has(k) ? Number(v) : v]))];
}

/** Every format problem with an icon's art (empty when it is valid). */
export function validateArt(svg: string): string[] {
  let root: Element;
  try {
    root = parseXml(svg);
  } catch (error) {
    return [(error as Error).message];
  }
  const errors: string[] = [];
  for (const [key, value] of Object.entries(ROOT)) {
    if (root.attrs[key] !== value) errors.push(`<svg> needs ${key}="${value}"`);
  }
  for (const key of Object.keys(root.attrs)) {
    if (!(key in ROOT)) errors.push(`<svg> may not carry ${key}`);
  }
  const parts = new Set<string>();
  const shapes: Element[] = [];
  const checkShape = (element: Element) => {
    const allowed = SHAPES[element.tag];
    if (!allowed) return errors.push(`<${element.tag}> is not a shape`);
    for (const key of Object.keys(element.attrs)) {
      if (!allowed.includes(key)) errors.push(`<${element.tag}> may not carry ${key}`);
    }
    if (element.children.length) errors.push(`<${element.tag}> may not have children`);
    shapes.push(element);
  };
  for (const child of root.children) {
    if (child.tag !== "g") {
      checkShape(child);
      continue;
    }
    const name = child.attrs["data-part"];
    if (!name || !KEBAB.test(name)) errors.push("Each <g> needs a kebab-case data-part");
    else if (parts.has(name)) errors.push(`Part "${name}" is named twice`);
    else parts.add(name);
    for (const key of Object.keys(child.attrs)) {
      if (key !== "data-part") errors.push(`<g> may not carry ${key}`);
    }
    if (!child.children.length) errors.push(`Part "${name}" has no shapes`);
    child.children.forEach((element) =>
      element.tag === "g" ? errors.push("Parts may not be nested") : checkShape(element),
    );
  }
  if (!shapes.length) errors.push("The art has no shapes");
  if (errors.length) return errors;
  for (const shape of shapes) {
    const outside = shapePoints(shapeNode(shape)).some(
      ([x, y]) => x < PADDING - 1e-9 || y < PADDING - 1e-9 || x > 24 - PADDING + 1e-9 || y > 24 - PADDING + 1e-9,
    );
    if (outside) errors.push(`<${shape.tag}> reaches into the ${PADDING}-unit padding`);
  }
  return errors;
}

/** The art as nodes: each part a `g` holding its shapes, the static remainder as plain shapes. */
export function parseArt(svg: string): ArtNode[] {
  return parseXml(svg).children.map((child) =>
    child.tag === "g" ? ["g", { "data-part": child.attrs["data-part"] }, child.children.map(shapeNode)] : shapeNode(child),
  );
}

const strings = (value: unknown) => Array.isArray(value) && value.every((item) => typeof item === "string");

/** Every problem with an icon's metadata (empty when it is valid). */
export function validateMetadata(metadata: unknown, fileName: string): string[] {
  if (!metadata || typeof metadata !== "object") return ["The metadata must be an object"];
  const m = metadata as Record<string, unknown>;
  const errors: string[] = [];
  if (typeof m.name !== "string" || !KEBAB.test(m.name)) errors.push("name must be a kebab-case slug");
  else if (m.name !== fileName) errors.push(`name "${m.name}" must match its file name "${fileName}"`);
  if (typeof m.title !== "string" || !m.title.trim()) errors.push("title is missing");
  if (!strings(m.tags) || !(m.tags as string[]).length) errors.push("tags must list at least one tag");
  if (!strings(m.aliases)) errors.push("aliases must be a list (it may be empty)");
  if (!strings(m.categories) || !(m.categories as string[]).length) errors.push("categories must list at least one");
  else {
    for (const category of m.categories as string[]) {
      if (!(CATEGORIES as readonly string[]).includes(category)) errors.push(`"${category}" is not a category`);
    }
  }
  if (m.featured !== undefined && typeof m.featured !== "boolean") errors.push("featured must be true or false");
  for (const key of Object.keys(m)) {
    if (!(METADATA_KEYS as string[]).includes(key)) errors.push(`Unknown key ${key}`);
  }
  return errors;
}

/** Each keyframe's value at rest: the runtime's, plus `turn` (a spin starts at 0). */
const REST: Record<string, number> = { ...RUNTIME_REST, turn: 0 };

function trackErrors(track: MotionTrack, where: string): string[] {
  const errors: string[] = [];
  if (!(track.duration > 0)) errors.push(`${where}: duration must be above 0`);
  if (track.draw) return errors;
  for (const [key, values] of Object.entries(track.keyframes ?? {})) {
    if (!values) continue;
    if (!(key in REST)) errors.push(`${where}: unknown keyframe ${key}`);
    const rest = REST[key];
    if (values.length < 2 || values[0] !== rest) errors.push(`${where}: ${key} must start at rest (${rest})`);
    if (key !== "turn" && values.at(-1) !== rest) errors.push(`${where}: ${key} must end at rest (${rest})`);
  }
  return errors;
}

function dialErrors({ dials, intensity, seamless }: IconMotionFile): string[] {
  if (!dials || typeof dials.intensity !== "boolean" || typeof dials.loop !== "boolean") {
    return ["dials must declare intensity and loop (true or false)"];
  }
  const errors: string[] = [];
  if (dials.intensity && !(intensity && intensity.max > intensity.min)) {
    errors.push("The Intensity dial needs an intensity range wider than 1");
  }
  if (dials.loop && !seamless) errors.push("The Loop dial needs a seamless motion");
  return errors;
}

const NUMERIC_DEFAULTS = ["duration", "delay", "repeatDelay", "intensity", "size", "strokeWidth"] as const;

function defaultErrors(motion: IconMotionFile, art: ArtNode[]): string[] {
  const { defaults = {}, dials, intensity } = motion;
  const errors: string[] = [];
  const within = (key: (typeof NUMERIC_DEFAULTS)[number], value: unknown) => {
    const { min, max } =
      key === "intensity"
        ? (intensity ?? RANGES.intensity)
        : key === "duration"
          ? durationRange(designedDuration({ motion, art }))
          : RANGES[key];
    if (typeof value !== "number" || value < min || value > max) errors.push(`defaults.${key} must be ${min} to ${max}`);
  };
  for (const [key, value] of Object.entries(defaults)) {
    if (key === "repeatDelay" && !dials?.loop) errors.push("defaults.repeatDelay needs the Loop dial");
    if ((NUMERIC_DEFAULTS as readonly string[]).includes(key)) within(key as (typeof NUMERIC_DEFAULTS)[number], value);
    else if (key === "trigger") {
      if (!TRIGGERS.includes(value as never)) errors.push(`defaults.trigger must be one of ${TRIGGERS.join(", ")}`);
    } else if (key === "loop") {
      if (!isLoop(value)) errors.push('defaults.loop must be true, false, "infinite" or a count from 2 to 10');
      else if (value && !dials?.loop) errors.push("defaults.loop needs the Loop dial");
    } else if (key === "easing") {
      // A default easing must already be safe: what the runtime would play unchanged.
      const safe = fitEasing(value, safeOvershoot(motion, art));
      if (!safe || JSON.stringify(safe) !== JSON.stringify(value)) {
        errors.push("defaults.easing must be \"authored\" or a curve or spring within the icon's safe overshoot");
      }
    } else if (key === "absoluteStrokeWidth") {
      if (typeof value !== "boolean") errors.push("defaults.absoluteStrokeWidth must be true or false");
    } else if (key === "color") {
      if (typeof value !== "string" || !value) errors.push("defaults.color must be a CSS colour");
    } else errors.push(`Unknown default ${key}`);
  }
  return errors;
}

/** Every problem with an icon's motion file, against its art (empty when it is valid). */
/** How long one play may last as designed, in seconds (docs/motion-brief.md, rule 4). */
const DESIGNED_SECONDS = { min: 0.4, max: 0.9 };

export function validateMotion(motion: IconMotionFile | undefined, art: ArtNode[]): string[] {
  if (!motion || typeof motion !== "object" || !Array.isArray(motion.steps)) return ["The motion file is missing"];
  const errors: string[] = [];
  const inArt = new Set(art.filter(([tag]) => tag === "g").map(([, attrs]) => String(attrs["data-part"])));
  for (const name of Object.keys(motion.parts ?? {})) {
    if (!inArt.has(name)) errors.push(`The motion moves part "${name}", which the art doesn't have`);
  }
  if (!motion.steps.length || motion.steps.some((step) => !step.length)) errors.push("Every step needs a track");
  motion.steps.forEach((step, i) =>
    step.forEach((track) => {
      const where = `step ${i + 1}, ${track.part}`;
      if (!(track.part in (motion.parts ?? {}))) errors.push(`${where}: the part isn't declared in parts`);
      errors.push(...trackErrors(track, where));
    }),
  );
  if (motion.intensity && !(motion.intensity.min <= 1 && motion.intensity.max >= 1 && motion.intensity.min > 0)) {
    errors.push("The intensity range must include 1 and stay above 0");
  }
  if (typeof motion.seamless !== "boolean") errors.push("seamless must be true or false");
  errors.push(...dialErrors(motion));
  if (errors.length) return errors;
  // The motion brief's Short rule: one play lasts 400–900 ms as designed.
  const designed = designedDuration({ motion, art });
  if (designed < DESIGNED_SECONDS.min || designed > DESIGNED_SECONDS.max) {
    errors.push(`The designed cycle is ${designed} s: keep one play to 400–900 ms`);
  }
  errors.push(...defaultErrors(motion, art));
  if (errors.length) return errors;
  const highest = motion.intensity?.max ?? 1;
  if (overflow(motion, art, highest) > 1e-9) {
    errors.push(`At intensity ${highest} a moving part's stroke leaves the 24×24 box`);
  }
  // Any custom easing is held to the measured overshoot: under the worst of them it must still fit.
  const overshoot = safeOvershoot(motion, art);
  if (motion.overshoot !== undefined && motion.overshoot !== overshoot) {
    errors.push(`overshoot is measured from the art (${overshoot}): leave it out`);
  }
  if (overflow(motion, art, highest, 1.5, 48, overshoot) > 1e-9) {
    errors.push(`At intensity ${highest} a custom easing's overshoot of ${overshoot} leaves the 24×24 box`);
  }
  return errors;
}

/** Narrows metadata that validateMetadata found no problem with. */
const isMetadata = (metadata: unknown, errors: string[]): metadata is IconMetadata => errors.length === 0;

/** Reads an icon's three files into its catalog entry; throws with every problem when any is invalid. */
export function readIcon({
  name,
  svg,
  metadata,
  motion,
}: {
  name: string;
  svg: string;
  metadata: unknown;
  motion: IconMotionFile | undefined;
}): IconSource {
  const artErrors = validateArt(svg);
  const art = artErrors.length ? [] : parseArt(svg);
  const metadataErrors = validateMetadata(metadata, name);
  const errors = [...artErrors, ...metadataErrors, ...(artErrors.length ? [] : validateMotion(motion, art))];
  if (errors.length || !motion || !isMetadata(metadata, metadataErrors)) {
    throw new Error(`Icon "${name}" is invalid:\n- ${errors.join("\n- ")}`);
  }
  const { featured, ...rest } = metadata;
  const { dials, defaults = {}, ...authored } = motion;
  // How far a custom easing may overshoot, measured from the art (the runtime holds every easing to it).
  const iconMotion: IconMotion = { ...authored, overshoot: safeOvershoot(authored, art) };
  return { ...rest, ...(featured && { featured }), art, motion: iconMotion, dials, defaults };
}
