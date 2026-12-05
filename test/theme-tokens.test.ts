import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

// Guards the colour tokens in app/tokens.css against contrast regressions.
// Thresholds are WCAG 2.x: 7:1 for body text, 4.5:1 for secondary text and
// labels on fills, 3:1 for UI parts (focus ring, selected marks).

const css = readFileSync(join(process.cwd(), "app/tokens.css"), "utf8");

function block(selector: string) {
  const start = css.indexOf(`${selector} {`);
  if (start < 0) throw new Error(`no block for ${selector}`);
  const body = css.slice(css.indexOf("{", start) + 1, css.indexOf("}", start));
  const vars = new Map<string, string>();
  for (const m of body.matchAll(/(--[\w-]+):\s*([^;]+);/g)) vars.set(m[1], m[2].trim());
  return vars;
}

type Rgba = [number, number, number, number];

/** #rrggbb[aa] or oklch(L C H [/ A]) → linear sRGB plus alpha. */
function parse(value: string): Rgba {
  const hex = value.match(/^#([0-9a-f]{6})([0-9a-f]{2})?$/i);
  if (hex) {
    const channel = (i: number) => toLinear(parseInt(hex[1].slice(i, i + 2), 16) / 255);
    return [channel(0), channel(2), channel(4), hex[2] ? parseInt(hex[2], 16) / 255 : 1];
  }
  const m = value.match(/^oklch\(\s*([\d.]+)\s+([\d.]+)\s+([\d.]+)(?:\s*\/\s*([\d.]+))?\s*\)$/);
  if (!m) throw new Error(`not a hex or oklch colour: ${value}`);
  const [L, C, H] = [Number(m[1]), Number(m[2]), (Number(m[3]) * Math.PI) / 180];
  const a = C * Math.cos(H);
  const b = C * Math.sin(H);
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const mm = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  const clamp = (x: number) => Math.min(1, Math.max(0, x));
  return [
    clamp(4.0767416621 * l - 3.3077115913 * mm + 0.2309699292 * s),
    clamp(-1.2684380046 * l + 2.6097574011 * mm - 0.3413193965 * s),
    clamp(-0.0041960863 * l - 0.7034186147 * mm + 1.707614701 * s),
    m[4] === undefined ? 1 : Number(m[4]),
  ];
}

const toSrgb = (x: number) => (x <= 0.0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - 0.055);
const toLinear = (x: number) => (x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4);

/** Composites a translucent colour over an opaque one (in gamma space, as browsers do). */
function over(top: Rgba, under: Rgba): Rgba {
  const mix = (i: number) =>
    toLinear(toSrgb(top[i]) * top[3] + toSrgb(under[i]) * (1 - top[3]));
  return [mix(0), mix(1), mix(2), 1];
}

const luminance = ([r, g, b]: Rgba) => 0.2126 * r + 0.7152 * g + 0.0722 * b;

function contrast(fg: Rgba, bg: Rgba) {
  const [a, b] = [luminance(over(fg, bg)), luminance(bg)];
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

describe.each([
  ["dark", ':root,\n[data-theme="dark"]'],
  ["light", '[data-theme="light"]'],
])("%s theme tokens", (_, selector) => {
  const vars = block(selector);
  const color = (name: string) => {
    const value = vars.get(name);
    if (!value) throw new Error(`missing ${name}`);
    return parse(value);
  };
  const grounds = ["--bg", "--surface", "--surface-2", "--surface-3"];

  it.each(grounds)("ink reads at 7:1 on %s", (ground) => {
    expect(contrast(color("--ink"), color(ground))).toBeGreaterThanOrEqual(7);
  });

  it.each(grounds)("reading text (ink-2) reads at 7:1 on %s", (ground) => {
    expect(contrast(color("--ink-2"), color(ground))).toBeGreaterThanOrEqual(7);
  });

  it.each(grounds)("muted reads at 4.5:1 on %s", (ground) => {
    expect(contrast(color("--muted"), color(ground))).toBeGreaterThanOrEqual(4.5);
  });

  it("the accent fill carries its label at 4.5:1", () => {
    expect(contrast(color("--accent-ink"), color("--accent"))).toBeGreaterThanOrEqual(4.5);
  });

  it.each(["--bg", "--surface"])("the accent reads as text at 4.5:1 on %s", (ground) => {
    expect(contrast(color("--accent"), color(ground))).toBeGreaterThanOrEqual(4.5);
  });

  // Syntax colours for code frames (the --sh-* variables sugar-high reads).
  it.each([
    "--code-keyword",
    "--code-string",
    "--code-entity",
    "--code-property",
    "--code-class",
    "--code-comment",
    "--code-sign",
  ])("syntax colour %s reads at 4.5:1 on the code frame (surface)", (token) => {
    expect(contrast(color(token), color("--surface"))).toBeGreaterThanOrEqual(4.5);
  });

  it("ink stays readable on the accent wash used for selected items", () => {
    const wash = over(color("--accent-soft"), color("--surface"));
    expect(contrast(color("--ink"), wash)).toBeGreaterThanOrEqual(7);
  });
});
