// An icon's source: three files in icons/ (<name>.svg, <name>.json and
// <name>.motion.ts). This module parses the art and checks all three against
// the format, for the build step (scripts/build-icons.mjs) and the catalog.
// It has no runtime imports, so Node can run it as it is.
import type { ArtNode, IconMotion, MotionTrack } from "@/lib/engine";
import { shapePoints } from "./geometry";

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

/** An icon read from its source: metadata, art and motion. */
export type IconSource = IconMetadata & { art: ArtNode[]; motion: IconMotion };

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
    if (!["name", "title", "tags", "aliases", "categories", "featured"].includes(key)) errors.push(`Unknown key ${key}`);
  }
  return errors;
}

const REST: Record<string, number> = { rotate: 0, turn: 0, x: 0, y: 0, scale: 1, scaleX: 1, scaleY: 1 };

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

/** Every problem with an icon's motion, against its art (empty when it is valid). */
export function validateMotion(motion: IconMotion | undefined, art: ArtNode[]): string[] {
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
  return errors;
}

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
  motion: IconMotion | undefined;
}): IconSource {
  const artErrors = validateArt(svg);
  const art = artErrors.length ? [] : parseArt(svg);
  const errors = [
    ...artErrors,
    ...validateMetadata(metadata, name),
    ...(artErrors.length ? [] : validateMotion(motion, art)),
  ];
  if (errors.length) throw new Error(`Icon "${name}" is invalid:\n- ${errors.join("\n- ")}`);
  const { featured, ...rest } = metadata as IconMetadata;
  return { ...rest, ...(featured && { featured }), art, motion: motion! };
}
