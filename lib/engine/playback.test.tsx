// Engine seam: playback over time. Regression tests for three bugs seen on
// the live site, each driving a *generated* component (the shipped runtime):
// - beads: from the second play on, a draw broke into tiny round dots;
// - the snap: an animation ended a frame short of the static icon, then jumped;
// - loops: a cycle started over from a reset (a wiped draw, a stalled spin).
import { act, render } from "@testing-library/react";
import { createRef, type ComponentType, type Ref } from "react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { defaultConfig } from "@/lib/config";
import {
  type AnimatedIconConfig,
  type AnimatedIconHandle,
  type AnimationLayer,
  type Choreography,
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

const DRAW: Choreography = {
  parts: { icon: {} },
  steps: [[{ part: "icon", draw: true, stagger: 0.05, duration: 0.25, ease: LINEAR }]],
  maxIntensity: 1,
};

function config(overrides: Partial<AnimatedIconConfig>): AnimatedIconConfig {
  return { ...defaultConfig, trigger: "manual", layers: [], ...overrides };
}

async function renderIcon(config: AnimatedIconConfig, nodes: IconNode = NODES) {
  const { exports } = compileComponent(await generateComponent({ name: "lines", nodes, config }));
  const Lines = exports.Lines as ComponentType<{ ref?: Ref<AnimatedIconHandle> }>;
  const ref = createRef<AnimatedIconHandle>();
  const { container } = render(<Lines ref={ref} />);
  const svg = container.querySelector("svg")!;
  return { svg, start: () => act(() => ref.current!.start()), stop: () => act(() => ref.current!.stop()) };
}

async function sample<T>(read: () => T, ms: number): Promise<T[]> {
  const readings: T[] = [];
  const end = performance.now() + ms;
  while (performance.now() < end) {
    readings.push(read());
    await new Promise((resolve) => setTimeout(resolve, 8));
  }
  readings.push(read());
  return readings;
}

const hidden = (el: Element) => (el as SVGElement).style.visibility === "hidden";

/**
 * How much ink each subpath of the icon shows, keyed by where it starts,
 * read the way a browser paints it: a dash pattern repeats along the
 * stroke and starts over at every subpath, in units of the element's
 * pathLength when it has one.
 */
function ink(svg: SVGSVGElement): Record<string, number> {
  const drawn: Record<string, number> = {};
  for (const el of svg.querySelectorAll("path")) {
    const d = el.getAttribute("d")!;
    const total = geometry.getTotalLength.call(el);
    const scale = total / Number(el.getAttribute("pathLength") ?? total);
    const pattern = el.getAttribute("stroke-dasharray");
    const [dash, gap] = pattern === null ? [Infinity, 0] : pattern.split(/[\s,]+/).map((v) => Number(v) * scale);
    for (const [, x, y, h] of d.matchAll(/M(-?[\d.]+)[ ,](-?[\d.]+)h(-?[\d.]+)/g)) {
      const length = Math.abs(+h);
      const periods = Math.floor(length / (dash + gap));
      const covered = dash === Infinity ? length : periods * dash + Math.min(dash, length - periods * (dash + gap));
      const key = `${x},${y}`;
      const shown = hidden(el) || el.style.opacity === "0" ? 0 : covered;
      drawn[key] = Math.max(drawn[key] ?? 0, shown);
    }
  }
  return drawn;
}

/** Every dash pattern on the icon: its dash and gap in the stroke's own units, and the stroke's length. */
function dashes(svg: SVGSVGElement) {
  return [...svg.querySelectorAll("path")].flatMap((el) => {
    const pattern = el.getAttribute("stroke-dasharray");
    if (pattern === null || hidden(el)) return [];
    const [dash, gap] = pattern.split(/[\s,]+/).map(Number);
    const length = Number(el.getAttribute("pathLength") ?? geometry.getTotalLength.call(el));
    return [{ dash, gap, length }];
  });
}

describe("Engine playback: drawing is one stroke on every play (beads)", () => {
  it("draws one dash in the stroke's own units on the first play, the second, and a replay mid-draw", async () => {
    const { svg, start } = await renderIcon(config({ custom: { speed: 1, intensity: 1, loop: false, choreography: DRAW } }));

    const readings = [];
    start();
    readings.push(...(await sample(() => dashes(svg), 400)));
    start();
    readings.push(...(await sample(() => dashes(svg), 120)));
    // Again, partway through.
    start();
    readings.push(...(await sample(() => dashes(svg), 400)));

    expect(readings.flat().length).toBeGreaterThan(10);
    for (const { dash, gap, length } of readings.flat()) {
      // One dash, no longer than the stroke, and no second dash on it: a
      // pattern in the wrong units repeats along the stroke as beads.
      expect(dash).toBeLessThanOrEqual(length);
      expect(gap).toBeGreaterThan(length);
    }
  });

  it("draws a path's subpaths one after another, not all at once", async () => {
    const { svg, start } = await renderIcon(config({ custom: { speed: 1, intensity: 1, loop: false, choreography: DRAW } }));

    for (let play = 0; play < 2; play += 1) {
      start();
      const readings = await sample(() => ink(svg), 450);

      // The second subpath gets ink only once the first is drawn through.
      expect(readings.some((r) => r["14,18"] > 0 && r["14,18"] < 12)).toBe(true);
      for (const r of readings) if (r["14,18"] > 0) expect(r["2,18"]).toBe(8);
    }
    // Then it is the static path again: no stand-ins, nothing left on it.
    const paths = svg.querySelectorAll("path");
    expect(paths).toHaveLength(2);
    expect(Object.fromEntries([...paths[1].attributes].map((a) => [a.name, a.value]))).toEqual({ d: "M2 18h8M14 18h12" });
  });
});

describe("Engine playback: an animation lands on the static frame (the snap)", () => {
  it("draws up to the last frame: ink only ever grows a little at a time, never jumps to the static icon", async () => {
    const { svg, start } = await renderIcon(config({ custom: { speed: 1, intensity: 1, loop: false, choreography: DRAW } }));

    for (let play = 0; play < 3; play += 1) {
      start();
      const readings = await sample(() => ({ ink: ink(svg), dashes: dashes(svg) }), 450);

      readings.forEach(({ ink, dashes }, i) => {
        // No full-length dash: a finished stroke is the static one, the
        // frame it finishes (a closed shape would otherwise show its seam).
        for (const { dash, length } of dashes) expect(dash).toBeLessThan(length);
        if (i === 0) return;
        for (const key of Object.keys(ink)) expect(ink[key] - readings[i - 1].ink[key]).toBeLessThan(5);
      });
      expect(readings.at(-1)!.ink).toEqual({ "2,6": 20, "2,18": 8, "14,18": 12 });
    }
  });

  it("brings a spring to rest without a last jump", async () => {
    const pulse: AnimationLayer = {
      ...defaultConfig.layers[0],
      preset: "pulse",
      target: "whole",
      transition: { type: "spring", bounce: 0.5, visualDuration: 0.25 },
    };
    const { svg, start } = await renderIcon(config({ layers: [pulse] }));
    const group = svg.querySelector<SVGGElement>("[data-layer]")!;
    const scale = () => {
      const match = group.style.transform.match(/scale\(([\d.e-]+)\)/);
      return match ? Number(match[1]) : 1;
    };

    start();
    const readings = await sample(scale, 1500);

    expect(Math.max(...readings)).toBeGreaterThan(1.05);
    expect(readings.at(-1)).toBe(1);
    // The last reading off rest is already within a hair of it.
    const last = readings.findLast((value) => value !== 1)!;
    expect(Math.abs(last - 1)).toBeLessThan(0.001);
  });
});

describe("Engine playback: loops are seamless", () => {
  it("spins a turn-only choreography on and on at an even speed, with no rest", async () => {
    // The settings gear's shape: one part that turns once, eased in and out.
    const spin: Choreography = {
      parts: { gear: { pivot: [12, 12] } },
      steps: [[{ part: "gear", keyframes: { turn: [0, 1] }, duration: 0.4, ease: [0.65, 0, 0.35, 1] }]],
      maxIntensity: 2,
    };
    const { svg, start, stop } = await renderIcon(
      config({ trigger: "manual", custom: { speed: 1, intensity: 1, loop: true, choreography: spin } }),
    );
    const gear = svg.querySelector<SVGGElement>('[data-motion-part="gear"]')!;
    const angle = () => Number(gear.style.transform.match(/rotate\((-?[\d.e-]+)deg\)/)?.[1] ?? 0);

    start();
    const readings: { t: number; angle: number }[] = [];
    const begin = performance.now();
    await sample(() => readings.push({ t: performance.now() - begin, angle: angle() }), 1300);
    stop();

    // Turned three times over (900°/s), never standing still or slowing: in
    // every 100 ms it turns its even share, give or take a frame.
    let turned = 0;
    let windowStart = readings.find((r) => r.t > 100)!;
    for (const r of readings) {
      if (r.t <= windowStart.t) continue;
      if (r.t - windowStart.t < 100) continue;
      let step = r.angle - windowStart.angle;
      step = ((step % 360) + 540) % 360 - 180;
      const expected = (900 * (r.t - windowStart.t)) / 1000;
      expect(step).toBeGreaterThan(expected * 0.6);
      turned += step;
      windowStart = r;
    }
    expect(turned).toBeGreaterThan(720);
  });

  it("undraws a looping draw-on before drawing it again: never wipes the drawn icon", async () => {
    const { svg, start, stop } = await renderIcon(
      config({ trigger: "manual", custom: { speed: 2, intensity: 1, loop: true, choreography: DRAW } }),
    );

    start();
    const readings = await sample(() => ink(svg), 1800);
    stop();

    const lines = Object.keys(readings[0]);
    // Two full cycles: drawn, then (after the rest) undrawn and drawn again.
    const full = (r: Record<string, number>) => lines.every((key) => r[key] === (key === "14,18" ? 12 : key === "2,18" ? 8 : 20));
    const cycles = readings.filter((r, i) => i > 0 && full(r) && !full(readings[i - 1])).length;
    expect(cycles).toBeGreaterThanOrEqual(2);
    // Ink only ever comes and goes a little at a time.
    readings.forEach((r, i) => {
      if (i === 0) return;
      for (const key of lines) expect(Math.abs(r[key] - readings[i - 1][key])).toBeLessThan(10);
    });
  });
});
