// Normalises hand-written or editor-exported icon art into the source format
// (see ./source.ts): the root written exactly as the format asks, coordinates
// snapped to the 0.05 grid bell is drawn on, editor attributes, ids, styles
// and metadata stripped, translate/scale transforms (and a square viewBox
// other than 0 0 24 24) baked into the coordinates, plain groups flattened,
// `data-part` groups kept. Anything it can't bake or that isn't art (a
// rotation, a skew, a non-uniform scale of a circle, text, an image) is
// rejected rather than guessed at. scripts/normalize-icon.mjs runs it on a
// file (`npm run icons:normalize -- icons/<name>.svg`). Plain TypeScript, so
// Node runs it as it is.
import { validateArt } from "./source";

/** The grid every coordinate snaps to, in viewBox units: bell's precision. */
export const GRID = 0.05;

const ROOT_LINE =
  '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">';

/** Each shape's geometry attributes, in the order they're written. */
const SHAPES: Record<string, string[]> = {
  path: ["d"],
  circle: ["cx", "cy", "r"],
  ellipse: ["cx", "cy", "rx", "ry"],
  line: ["x1", "y1", "x2", "y2"],
  rect: ["x", "y", "width", "height", "rx", "ry"],
  polyline: ["points"],
  polygon: ["points"],
};

/** Elements an editor adds that carry no art: dropped with a note. */
const DROPPED = new Set(["title", "desc", "metadata", "defs", "style"]);

export type NormalizeResult = {
  /** The normalised art. */
  svg: string;
  /** What changed, one line each (empty when the art was already normal). */
  changes: string[];
  /** Format problems the normalised art still has (from validateArt): padding, say. */
  problems: string[];
};

type Element = { tag: string; attrs: Record<string, string>; children: Element[] };

/** A transform that only scales and translates: p → (sx·x + tx, sy·y + ty). */
type Affine = { sx: number; sy: number; tx: number; ty: number };

const IDENTITY: Affine = { sx: 1, sy: 1, tx: 0, ty: 0 };

/** `outer` applied after `inner`. */
const compose = (outer: Affine, inner: Affine): Affine => ({
  sx: outer.sx * inner.sx,
  sy: outer.sy * inner.sy,
  tx: outer.sx * inner.tx + outer.tx,
  ty: outer.sy * inner.ty + outer.ty,
});

const isIdentity = (t: Affine) => t.sx === 1 && t.sy === 1 && t.tx === 0 && t.ty === 0;

/** Parses XML loosely, the way editors write it: declarations, comments, either quote. */
function parseXml(text: string): Element {
  const cleaned = text
    .replace(/<\?[\s\S]*?\?>/g, "")
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<!DOCTYPE[^>]*>/gi, "")
    .replace(/<!\[CDATA\[[\s\S]*?\]\]>/g, "");
  const root: Element = { tag: "#root", attrs: {}, children: [] };
  const stack = [root];
  const token = /<(\/?)([a-zA-Z][\w:.-]*)((?:\s+[\w:.-]+\s*=\s*(?:"[^"]*"|'[^']*'))*)\s*(\/?)>/g;
  let match: RegExpExecArray | null;
  while ((match = token.exec(cleaned))) {
    const [, closing, tag, attrText, selfClosing] = match;
    if (closing) {
      if (stack.length < 2 || stack.at(-1)!.tag !== tag) throw new Error(`Unbalanced </${tag}>`);
      stack.pop();
      continue;
    }
    const attrs: Record<string, string> = {};
    for (const [, key, , dq, sq] of attrText.matchAll(/([\w:.-]+)\s*=\s*("([^"]*)"|'([^']*)')/g)) {
      attrs[key] = dq ?? sq;
    }
    const element = { tag, attrs, children: [] };
    stack.at(-1)!.children.push(element);
    if (!selfClosing) stack.push(element);
  }
  if (stack.length !== 1) throw new Error(`Unclosed <${stack.at(-1)!.tag}>`);
  const svg = root.children.find((child) => child.tag === "svg");
  if (!svg || root.children.length !== 1) throw new Error("The art must be one <svg>");
  return svg;
}

const NUMBER = /[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?/gi;
const numbers = (text: string) => (text.match(NUMBER) ?? []).map(Number);

/** Parses a transform list into one scale-and-translate; throws on what can't be baked. */
function parseTransform(text: string | undefined): Affine {
  let result = IDENTITY;
  if (!text) return result;
  for (const [, name, args] of text.matchAll(/([a-zA-Z]+)\s*\(([^)]*)\)/g)) {
    const v = numbers(args);
    let next: Affine;
    if (name === "translate") next = { sx: 1, sy: 1, tx: v[0] ?? 0, ty: v[1] ?? 0 };
    else if (name === "scale") next = { sx: v[0] ?? 1, sy: v[1] ?? v[0] ?? 1, tx: 0, ty: 0 };
    else if (name === "matrix" && v.length === 6 && v[1] === 0 && v[2] === 0) {
      next = { sx: v[0], sy: v[3], tx: v[4], ty: v[5] };
    } else if ((name === "rotate" || name === "skewX" || name === "skewY") && (v[0] ?? 0) === 0) continue;
    else throw new Error(`Can't bake transform ${name}(${args.trim()}): only translate and scale (redraw it unrotated)`);
    result = compose(result, next);
  }
  return result;
}

/** Snaps to the grid, as a plain number (no float noise). */
const snap = (value: number) => {
  const snapped = Number((Math.round(value / GRID) * GRID).toFixed(2));
  return Object.is(snapped, -0) ? 0 : snapped;
};

/** A number written compactly: no leading zero (".6", "-.5"). */
const compact = (value: number) => String(value).replace(/^(-?)0\./, "$1.");

/** Numbers joined the compact way paths are written: a sign or a second dot separates them. */
function joinCompact(values: number[]): string {
  let out = "";
  let previous = "";
  for (const value of values) {
    const text = compact(value);
    const glued = previous === "" || text.startsWith("-") || (text.startsWith(".") && /[.e]/.test(previous));
    out += (glued ? "" : " ") + text;
    previous = text;
  }
  return out;
}

const ARITY: Record<string, number> = { m: 2, l: 2, t: 2, h: 1, v: 1, c: 6, s: 4, q: 4, a: 7, z: 0 };

type Segment = { command: string; args: number[]; implicit: boolean };

/** Splits path data into segments, one per command (repeats split out and marked implicit). */
function parsePath(d: string): Segment[] {
  const segments: Segment[] = [];
  const re = /([MmLlHhVvCcSsQqTtAaZz])([^MmLlHhVvCcSsQqTtAaZz]*)/g;
  for (const [, command, argText] of d.matchAll(re)) {
    const lower = command.toLowerCase();
    let args: number[];
    if (lower === "a") {
      // Arc flags may be written run together ("0 011 1"): read them one digit each.
      args = [];
      let rest = argText;
      while (rest.trim()) {
        const index = args.length % 7;
        rest = rest.replace(/^[\s,]+/, "");
        if (!rest) break;
        if (index === 3 || index === 4) {
          if (!/^[01]/.test(rest)) throw new Error(`Bad arc flag in "${d}"`);
          args.push(Number(rest[0]));
          rest = rest.slice(1);
          continue;
        }
        const m = rest.match(/^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?/i);
        if (!m) throw new Error(`Can't read path data "${d}"`);
        args.push(Number(m[0]));
        rest = rest.slice(m[0].length);
      }
    } else args = numbers(argText);
    const arity = ARITY[lower];
    if (arity === 0) {
      segments.push({ command, args: [], implicit: false });
      continue;
    }
    if (!args.length || args.length % arity) throw new Error(`<path> command ${command} has ${args.length} numbers`);
    for (let i = 0; i < args.length; i += arity) {
      // A moveto's extra pairs are linetos.
      const repeat = i > 0 && lower === "m" ? (command === "m" ? "l" : "L") : command;
      segments.push({ command: repeat, args: args.slice(i, i + arity), implicit: i > 0 });
    }
  }
  return segments;
}

/** Applies a transform to path segments (absolute coordinates move, relative ones only scale). */
function transformPath(segments: Segment[], t: Affine): Segment[] {
  if (isIdentity(t)) return segments;
  const mirrored = t.sx * t.sy < 0;
  return segments.map((segment, index) => {
    let { command } = segment;
    const lower = command.toLowerCase();
    // A path's first moveto is absolute, however it's written.
    if (index === 0 && command === "m") command = "M";
    const absolute = command !== command.toLowerCase();
    const x = (v: number) => (absolute ? t.sx * v + t.tx : t.sx * v);
    const y = (v: number) => (absolute ? t.sy * v + t.ty : t.sy * v);
    const a = segment.args;
    let args: number[];
    if (lower === "h") args = [x(a[0])];
    else if (lower === "v") args = [y(a[0])];
    else if (lower === "a") {
      const [rx, ry, rotation, large, sweep, ex, ey] = a;
      if (Math.abs(t.sx) !== Math.abs(t.sy) && rotation % 180 !== 0) {
        throw new Error("Can't bake a non-uniform scale into a rotated arc");
      }
      args = [
        rx * Math.abs(t.sx),
        ry * Math.abs(t.sy),
        mirrored ? -rotation : rotation,
        large,
        mirrored ? 1 - sweep : sweep,
        x(ex),
        y(ey),
      ];
    } else args = a.map((v, i) => (i % 2 ? y(v) : x(v)));
    return { command, args, implicit: segment.implicit };
  });
}

function writePath(segments: Segment[]): string {
  let out = "";
  for (const { command, args, implicit } of segments) {
    const body = joinCompact(args);
    if (!implicit) out += command + body;
    else {
      // A repeat glues on only where a reader still splits the numbers: a sign,
      // or a leading dot after a number that already has its own dot.
      const last = out.match(/(?:\d*\.)?\d+$/)?.[0] ?? "";
      const glued = body.startsWith("-") || (body.startsWith(".") && last.includes("."));
      out += (glued ? "" : " ") + body;
    }
  }
  return out;
}

/** Snaps a path's numbers (never its arc flags). */
function snapPath(segments: Segment[]): Segment[] {
  return segments.map((segment) => ({
    ...segment,
    args: segment.args.map((v, i) => (segment.command.toLowerCase() === "a" && (i === 3 || i === 4) ? v : snap(v))),
  }));
}

type Notes = { changes: Set<string>; snapped: number };

/** A shape's geometry with the transform baked in and coordinates snapped. */
function normalizeShape(element: Element, t: Affine, notes: Notes): Element {
  const allowed = SHAPES[element.tag];
  for (const key of Object.keys(element.attrs)) {
    if (!allowed.includes(key) && key !== "transform") notes.changes.add(`dropped ${key} from <${element.tag}>`);
  }
  if (element.children.length) notes.changes.add(`dropped the children of <${element.tag}>`);
  const own = compose(t, parseTransform(element.attrs.transform));
  if (element.attrs.transform) notes.changes.add(`baked transform="${element.attrs.transform}"`);
  const out: Record<string, string> = {};
  const num = (key: string) => Number(element.attrs[key] ?? 0);
  const put = (key: string, value: number, original?: string) => {
    const snapped = snap(value);
    if (original !== undefined && Number(original) !== snapped && isIdentity(own)) notes.snapped += 1;
    out[key] = String(snapped);
  };
  const uniform = () => {
    if (Math.abs(own.sx) !== Math.abs(own.sy)) {
      throw new Error(`Can't bake a non-uniform scale into a <${element.tag}>`);
    }
    return Math.abs(own.sx);
  };
  switch (element.tag) {
    case "path": {
      const parsed = parsePath(element.attrs.d ?? "");
      const transformed = transformPath(parsed, own);
      const snapped = snapPath(transformed);
      if (isIdentity(own)) {
        snapped.forEach((s, i) => s.args.forEach((v, j) => (v !== parsed[i].args[j] ? (notes.snapped += 1) : 0)));
      }
      out.d = writePath(snapped);
      break;
    }
    case "circle": {
      const k = uniform();
      put("cx", own.sx * num("cx") + own.tx, element.attrs.cx);
      put("cy", own.sy * num("cy") + own.ty, element.attrs.cy);
      put("r", k * num("r"), element.attrs.r);
      break;
    }
    case "ellipse":
      put("cx", own.sx * num("cx") + own.tx, element.attrs.cx);
      put("cy", own.sy * num("cy") + own.ty, element.attrs.cy);
      put("rx", Math.abs(own.sx) * num("rx"), element.attrs.rx);
      put("ry", Math.abs(own.sy) * num("ry"), element.attrs.ry);
      break;
    case "line":
      put("x1", own.sx * num("x1") + own.tx, element.attrs.x1);
      put("y1", own.sy * num("y1") + own.ty, element.attrs.y1);
      put("x2", own.sx * num("x2") + own.tx, element.attrs.x2);
      put("y2", own.sy * num("y2") + own.ty, element.attrs.y2);
      break;
    case "rect": {
      const width = Math.abs(own.sx) * num("width");
      const height = Math.abs(own.sy) * num("height");
      put("x", own.sx * num("x") + own.tx - (own.sx < 0 ? width : 0), element.attrs.x);
      put("y", own.sy * num("y") + own.ty - (own.sy < 0 ? height : 0), element.attrs.y);
      put("width", width, element.attrs.width);
      put("height", height, element.attrs.height);
      if (element.attrs.rx !== undefined) put("rx", Math.abs(own.sx) * num("rx"), element.attrs.rx);
      if (element.attrs.ry !== undefined) put("ry", Math.abs(own.sy) * num("ry"), element.attrs.ry);
      break;
    }
    default: {
      const v = numbers(element.attrs.points ?? "");
      if (v.length % 2) throw new Error(`<${element.tag}> has an odd number of coordinates`);
      const placed = v.map((n, i) => snap(i % 2 ? own.sy * n + own.ty : own.sx * n + own.tx));
      if (isIdentity(own)) placed.forEach((n, i) => (n !== v[i] ? (notes.snapped += 1) : 0));
      out.points = placed.join(" ");
    }
  }
  return { tag: element.tag, attrs: out, children: [] };
}

/** The art's top level: part groups (each holding shapes) and loose shapes, transforms baked. */
function flatten(element: Element, t: Affine, inPart: string | undefined, notes: Notes): Element[] {
  const result: Element[] = [];
  for (const child of element.children) {
    if (DROPPED.has(child.tag) || child.tag.includes(":")) {
      notes.changes.add(`dropped <${child.tag}>`);
      continue;
    }
    if (SHAPES[child.tag]) {
      result.push(normalizeShape(child, t, notes));
      continue;
    }
    if (child.tag !== "g") throw new Error(`<${child.tag}> isn't art: redraw it as strokes`);
    const part = child.attrs["data-part"];
    for (const key of Object.keys(child.attrs)) {
      if (key !== "data-part" && key !== "transform") notes.changes.add(`dropped ${key} from <g>`);
    }
    if (child.attrs.transform) notes.changes.add(`baked transform="${child.attrs.transform}"`);
    const inner = compose(t, parseTransform(child.attrs.transform));
    if (part !== undefined) {
      if (inPart !== undefined) throw new Error(`Part "${part}" is nested in part "${inPart}": parts may not be nested`);
      result.push({ tag: "g", attrs: { "data-part": part }, children: flatten(child, inner, part, notes) });
    } else {
      if (!inPart) notes.changes.add("flattened a plain <g>");
      result.push(...flatten(child, inner, inPart, notes));
    }
  }
  return result;
}

function writeElement(element: Element, indent: string): string[] {
  const attrs = Object.entries(element.attrs)
    .map(([key, value]) => ` ${key}="${value}"`)
    .join("");
  if (element.tag !== "g") return [`${indent}<${element.tag}${attrs} />`];
  return [
    `${indent}<g${attrs}>`,
    ...element.children.flatMap((child) => writeElement(child, `${indent}  `)),
    `${indent}</g>`,
  ];
}

/** The art's frame: a square viewBox other than 0 0 24 24 baked as a scale and translate. */
function frameOf(root: Element): Affine {
  const box = root.attrs.viewBox ? numbers(root.attrs.viewBox) : [0, 0, Number(root.attrs.width ?? 24), Number(root.attrs.height ?? 24)];
  const [minX, minY, width, height] = box;
  if (box.length !== 4 || !(width > 0) || width !== height) {
    throw new Error(`The viewBox must be square (got "${root.attrs.viewBox}")`);
  }
  const k = 24 / width;
  return { sx: k, sy: k, tx: -minX * k, ty: -minY * k };
}

/** Normalises icon art into the source format; throws on anything it can't bake. */
export function normalizeIcon(input: string): NormalizeResult {
  const root = parseXml(input);
  const frame = frameOf(root);
  const notes: Notes = { changes: new Set(), snapped: 0 };
  if (!isIdentity(frame)) notes.changes.add(`baked viewBox="${root.attrs.viewBox}" into 0 0 24 24`);
  const top = flatten(root, frame, undefined, notes);
  const svg = [ROOT_LINE, ...top.flatMap((element) => writeElement(element, "  ")), "</svg>", ""].join("\n");
  if (svg === input) return { svg, changes: [], problems: validateArt(svg) };
  const changes = [...notes.changes];
  if (notes.snapped) changes.push(`snapped ${notes.snapped} coordinate(s) to the ${GRID} grid`);
  if (!changes.length) changes.push("rewrote the root and layout in the format");
  return { svg, changes, problems: validateArt(svg) };
}
