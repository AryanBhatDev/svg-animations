// Engine seam: what meaningful icon motion needs (round 5). Each test drives
// a *generated* component (the shipped runtime) and samples the SVG frame by
// frame:
// - partial turns: a part turns by a step of its symmetry, and a looping
//   step spins on with no frozen frame and no jump between cycles;
// - turn and scale on one track;
// - draw from the end;
// - a re-hover (or a trigger or config change) mid-play never sends a part
//   back to rest in one frame.
import { act, render } from "@testing-library/react";
import { createRef, type ComponentType, type Ref } from "react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { defaultConfig } from "@/lib/config";
import {
  type AnimatedIconConfig,
  type AnimatedIconConfigOverride,
  type AnimatedIconHandle,
  type Choreography,
  type CustomMotion,
  generateComponent,
  type IconNode,
} from "@/lib/engine";
import { compileComponent } from "@/test/compile-component";

// jsdom has no geometry. These icons are made of horizontal lines only
// (`M x y h n`, any number of subpaths), so lengths and end points are exact.
const geometry = {
  getTotalLength(this: Element) {
    return [...(this.getAttribute("d") ?? "").matchAll(/h(-?[\d.]+)/g)].reduce((sum, [, n]) => sum + Math.abs(+n), 0);
  },
  getPointAtLength(this: Element) {
    const moves = [...(this.getAttribute("d") ?? "").matchAll(/M(-?[\d.]+)[ ,](-?[\d.]+)h(-?[\d.]+)/g)];
    const [, x, y, h] = moves[moves.length - 1];
    return { x: +x + +h, y: +y };
  },
};

beforeEach(() => Object.assign(SVGElement.prototype, geometry));
afterEach(() => {
  for (const name of Object.keys(geometry)) delete (SVGElement.prototype as unknown as Record<string, unknown>)[name];
});

/** One line, and a path of two subpaths (a gap in the middle): 20 units each. */
const NODES: IconNode = [
  ["path", { d: "M2 6h20" }],
  ["path", { d: "M2 18h8M14 18h12" }],
];

const LINEAR: [number, number, number, number] = [0, 0, 1, 1];

function config(choreography: Choreography, custom: Partial<CustomMotion> = {}): AnimatedIconConfig {
  return {
    ...defaultConfig,
    trigger: "manual",
    layers: [],
    custom: { speed: 1, intensity: 1, loop: false, choreography, ...custom },
  };
}

async function renderIcon(defaults: AnimatedIconConfig) {
  const { exports } = compileComponent(await generateComponent({ name: "lines", nodes: NODES, config: defaults }));
  const Lines = exports.Lines as ComponentType<{ ref?: Ref<AnimatedIconHandle>; config?: AnimatedIconConfigOverride }>;
  const ref = createRef<AnimatedIconHandle>();
  const { container, rerender } = render(<Lines ref={ref} />);
  const svg = container.querySelector("svg")!;
  return {
    svg,
    part: (name: string) => svg.querySelector<SVGGElement>(`[data-motion-part="${name}"]`)!,
    start: () => act(() => ref.current!.start()),
    stop: () => act(() => ref.current!.stop()),
    reconfigure: (override: AnimatedIconConfigOverride) => act(() => rerender(<Lines ref={ref} config={override} />)),
  };
}

type Reading<T> = { t: number; v: T };

/** Reads every few milliseconds for `ms`, times measured from `begin`. */
async function sample<T>(read: () => T, ms: number, begin = performance.now()): Promise<Reading<T>[]> {
  const readings: Reading<T>[] = [];
  const end = performance.now() + ms;
  while (performance.now() < end) {
    readings.push({ t: performance.now() - begin, v: read() });
    await new Promise((resolve) => setTimeout(resolve, 8));
  }
  readings.push({ t: performance.now() - begin, v: read() });
  return readings;
}

/** The rotation and scale Motion has given a part group (0° and 1 at rest). */
function pose(group: Element) {
  const transform = (group as SVGElement).style.transform ?? "";
  const rotate = Number(transform.match(/rotate\((-?[\d.e-]+)deg\)/)?.[1] ?? 0);
  const scale = Number(transform.match(/scale\((-?[\d.e-]+)\)/)?.[1] ?? 1);
  return { rotate, scale, rest: ["", "none"].includes(transform) };
}

/**
 * An angle step folded into half a period either way: 350° on is 10° back.
 * A part with a symmetry looks the same a step on, so its period is that step.
 */
const fold = (degrees: number, period = 360) => ((((degrees + period / 2) % period) + period) % period) - period / 2;

const visible = (el: Element) => (el as SVGElement).style.visibility !== "hidden" && (el as SVGElement).style.opacity !== "0";

/**
 * Which stretch of a stroke is painted, as distances along it: a dash
 * pattern `dash gap` slid back by the offset. Null when nothing shows.
 */
function painted(el: Element): [number, number] | null {
  if (!visible(el)) return null;
  const pattern = el.getAttribute("stroke-dasharray");
  const length = geometry.getTotalLength.call(el);
  if (pattern === null) return [0, length];
  const [dash] = pattern.split(/[\s,]+/).map(Number);
  const from = -Number(el.getAttribute("stroke-dashoffset") ?? 0);
  return dash > 0 ? [from, Math.min(length, from + dash)] : null;
}

/** How much ink each subpath of the icon shows, keyed by where it starts. */
function ink(svg: SVGSVGElement): Record<string, number> {
  const drawn: Record<string, number> = {};
  for (const el of svg.querySelectorAll("path")) {
    const span = painted(el);
    for (const [, x, y, h] of (el.getAttribute("d") ?? "").matchAll(/M(-?[\d.]+)[ ,](-?[\d.]+)h(-?[\d.]+)/g)) {
      const key = `${x},${y}`;
      // Only one-subpath stand-ins draw partly; a path of several is all or nothing.
      const shown = span ? Math.min(Math.abs(+h), span[1] - span[0]) : 0;
      drawn[key] = Math.max(drawn[key] ?? 0, shown);
    }
  }
  return drawn;
}

/** A six-toothed gear: the first line, turning about the box's centre. */
const gear = (keyframes: { turn: number[]; scale?: number[] }, duration: number, ease = LINEAR): Choreography => ({
  parts: { gear: { shapes: [0], pivot: [12, 12], symmetry: 6 } },
  steps: [[{ part: "gear", keyframes, duration, ease }]],
  maxIntensity: 2,
});

describe("Engine: partial turns", () => {
  it("turns a part one step of its symmetry, then rests on the static frame, at any intensity", async () => {
    const { part, start } = await renderIcon(config(gear({ turn: [0, 1 / 6] }, 0.3), { intensity: 0.5 }));

    start();
    const readings = await sample(() => pose(part("gear")), 500);

    const angles = readings.map((r) => r.v.rotate);
    expect(Math.max(...angles)).toBeGreaterThan(50);
    expect(Math.max(...angles)).toBeLessThanOrEqual(60 + 1e-6);
    // It only ever turns on, then is put back at 0°: a step of its symmetry, the same frame.
    readings.forEach((r, i) => i > 0 && !r.v.rest && expect(r.v.rotate).toBeGreaterThanOrEqual(readings[i - 1].v.rotate));
    expect(readings.at(-1)!.v.rest).toBe(true);
  });

  it("loops a symmetry step as one endless spin: no frozen frame, no jump between cycles", async () => {
    // 60° in 0.2 s: 300°/s, so a cycle ends every 200 ms of the sampling.
    const { part, start, stop } = await renderIcon(config(gear({ turn: [0, 1 / 6] }, 0.2, [0.65, 0, 0.35, 1]), { loop: true }));

    const begin = performance.now();
    start();
    const readings = await sample(() => pose(part("gear")).rotate, 1300, begin);
    stop();

    let turned = 0;
    readings.forEach((r, i) => {
      if (i === 0) return;
      const step = fold(r.v - readings[i - 1].v);
      const elapsed = (r.t - readings[i - 1].t) / 1000;
      // Never back, never a jump: at most its even speed, give or take a frame.
      expect(step).toBeGreaterThanOrEqual(-1e-6);
      expect(step).toBeLessThan(300 * elapsed * 1.5 + 6);
      turned += step;
    });
    // And never standing still: every 100 ms it turns its even share.
    let from = readings.find((r) => r.t > 50)!;
    for (const r of readings) {
      if (r.t - from.t < 100) continue;
      const share = readings.filter((x) => x.t > from.t && x.t <= r.t).reduce((sum, x, i, all) => {
        const before = i === 0 ? from.v : all[i - 1].v;
        return sum + fold(x.v - before);
      }, 0);
      expect(share).toBeGreaterThan((300 * (r.t - from.t) * 0.6) / 1000);
      from = r;
    }
    expect(turned).toBeGreaterThan(300);
  });

  it("turns and scales a part on one track, as designed at any intensity", async () => {
    const turnAndShrink = gear({ turn: [0, 0.25, 0.5], scale: [1, 0.8, 1] }, 0.4);
    const { part, start } = await renderIcon(config(turnAndShrink, { intensity: 0.25 }));

    start();
    const readings = await sample(() => pose(part("gear")), 600);

    // Both at once: turned and shrunk on the same frames.
    expect(readings.some((r) => Math.abs(r.v.rotate) > 30 && r.v.scale < 0.9)).toBe(true);
    const scales = readings.map((r) => r.v.scale);
    // The shrink keeps a turning part in the box, so intensity leaves it as designed.
    expect(Math.min(...scales)).toBeLessThan(0.82);
    expect(Math.min(...scales)).toBeGreaterThanOrEqual(0.8 - 1e-6);
    expect(Math.max(...readings.map((r) => r.v.rotate))).toBeLessThanOrEqual(180 + 1e-6);
    expect(readings.at(-1)!.v.rest).toBe(true);
  });
});

describe("Engine: drawing from the end", () => {
  const fromEnd = (shapes: number[]): Choreography => ({
    parts: { stroke: { shapes } },
    steps: [[{ part: "stroke", draw: true, from: "end", duration: 0.3, ease: LINEAR }]],
    maxIntensity: 1,
  });

  it("draws a stroke from its last point back to its first, then rests on the static shape", async () => {
    const { svg, start } = await renderIcon(config(fromEnd([0])));
    const line = svg.querySelectorAll("path")[0];

    start();
    const readings = await sample(() => painted(line), 450);

    const spans = readings.map((r) => r.v).filter((span) => span !== null);
    // Partly drawn on many frames, and always ending at the stroke's end.
    expect(spans.filter(([from]) => from > 0.5).length).toBeGreaterThan(5);
    for (const [, to] of spans) expect(to).toBeCloseTo(20, 6);
    // Growing back towards its first point, never shrinking.
    spans.forEach(([from], i) => i > 0 && expect(from).toBeLessThanOrEqual(spans[i - 1][0] + 1e-6));
    expect(Object.fromEntries([...line.attributes].map((a) => [a.name, a.value]))).toEqual({ d: "M2 6h20" });
  });

  it("draws a path of several subpaths from the end: the last subpath first", async () => {
    const { svg, start } = await renderIcon(config(fromEnd([1])));

    start();
    const readings = await sample(() => ink(svg), 450);

    // The last subpath (from 14,18) draws first; the first only once it is drawn through.
    expect(readings.some((r) => r.v["14,18"] > 0 && r.v["14,18"] < 12 && !r.v["2,18"])).toBe(true);
    expect(readings.some((r) => r.v["2,18"] > 0 && r.v["2,18"] < 8)).toBe(true);
    for (const r of readings) if (r.v["2,18"] > 0) expect(r.v["14,18"]).toBe(12);
    const paths = svg.querySelectorAll("path");
    expect(paths).toHaveLength(2);
    expect(Object.fromEntries([...paths[1].attributes].map((a) => [a.name, a.value]))).toEqual({ d: "M2 18h8M14 18h12" });
  });
});

describe("Engine: a new start never snaps a part back to rest", () => {
  // A 30° swing out and back, linear: 150°/s, so a frame moves it a few degrees at most.
  const swing: Choreography = {
    parts: { arm: { shapes: [0], pivot: [12, 12] } },
    steps: [[{ part: "arm", keyframes: { rotate: [0, 30, 0] }, duration: 0.4, ease: LINEAR }]],
    maxIntensity: 1,
  };
  const smooth = (readings: Reading<number>[], perSecond: number, period = 360) =>
    readings.forEach((r, i) => {
      if (i === 0) return;
      const elapsed = (r.t - readings[i - 1].t) / 1000;
      expect(Math.abs(fold(r.v - readings[i - 1].v, period))).toBeLessThan(perSecond * elapsed * 1.5 + 4);
    });

  it("plays on through a re-hover mid-play, and comes to rest once", async () => {
    const { part, start } = await renderIcon(config(swing));

    const begin = performance.now();
    start();
    const readings = await sample(() => pose(part("arm")).rotate, 150, begin);
    start();
    readings.push(...(await sample(() => pose(part("arm")).rotate, 500, begin)));

    smooth(readings, 150);
    // One swing: it reaches its peak once and is back at rest by the end of the first play.
    expect(Math.max(...readings.map((r) => r.v))).toBeGreaterThan(25);
    const atRest = readings.findIndex((r, i) => i > 3 && r.v === 0);
    expect(readings[atRest].t).toBeLessThan(550);
    expect(readings.slice(atRest).every((r) => r.v === 0)).toBe(true);
  });

  it("draws on through a re-hover mid-draw: ink only ever grows", async () => {
    const draw: Choreography = {
      parts: { icon: {} },
      steps: [[{ part: "icon", draw: true, stagger: 0.05, duration: 0.3, ease: LINEAR }]],
      maxIntensity: 1,
    };
    const { svg, start } = await renderIcon(config(draw));

    start();
    const readings = await sample(() => ink(svg), 120);
    start();
    readings.push(...(await sample(() => ink(svg), 400)));

    const total = (r: Record<string, number>) => Object.values(r).reduce((sum, v) => sum + v, 0);
    readings.forEach((r, i) => i > 0 && expect(total(r.v)).toBeGreaterThanOrEqual(total(readings[i - 1].v) - 1e-6));
    expect(readings.at(-1)!.v).toEqual({ "2,6": 20, "2,18": 8, "14,18": 12 });
  });

  it("lets a loop's cycle finish when the loop is turned off, then stays at rest", async () => {
    const { part, start, reconfigure } = await renderIcon(config(swing, { loop: true }));

    const begin = performance.now();
    start();
    const readings = await sample(() => pose(part("arm")).rotate, 100, begin);
    reconfigure({ custom: { loop: false } });
    readings.push(...(await sample(() => pose(part("arm")).rotate, 1100, begin)));

    smooth(readings, 150);
    const atRest = readings.findIndex((r, i) => i > 3 && r.v === 0);
    expect(readings[atRest].t).toBeLessThan(550);
    expect(readings.slice(atRest).every((r) => r.v === 0)).toBe(true);
  });

  it("brakes a spin to its next resting pose when the trigger changes from loop", async () => {
    // A loop trigger starts it on mount: 60° in 0.2 s spins at 300°/s.
    const looping = { ...config(gear({ turn: [0, 1 / 6] }, 0.2)), trigger: "loop" as const };
    const { part, reconfigure } = await renderIcon(looping);

    const begin = performance.now();
    const readings = await sample(() => pose(part("gear")).rotate, 300, begin);
    reconfigure({ trigger: "hover" });
    readings.push(...(await sample(() => pose(part("gear")).rotate, 700, begin)));

    // It never jumps, nor turns back: it slows to a stop. (Put back at 0° from
    // a 60° step is no change at all: the gear looks the same.)
    smooth(readings, 300, 60);
    readings.forEach((r, i) => i > 0 && expect(fold(r.v - readings[i - 1].v, 60)).toBeGreaterThanOrEqual(-1e-6));
    const atRest = readings.findLastIndex((r) => r.v !== 0) + 1;
    expect(atRest).toBeLessThan(readings.length);
    // Its last turned pose is within a few degrees of a 60° step: put back at 0°, it looks the same.
    const last = readings[atRest - 1].v;
    expect(Math.abs(fold(last, 60))).toBeLessThan(4);
    expect(pose(part("gear")).rest).toBe(true);
  });
});
