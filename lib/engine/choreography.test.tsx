// Engine seam: fixed choreographies (an icon's Custom animation). Every test
// drives a *generated* component and observes what Motion does to the SVG.
import { act, render } from "@testing-library/react";
import { createRef, type ComponentType, type Ref } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { getIcon } from "@/lib/catalog";
import { defaultConfig } from "@/lib/config";
import {
  type AnimatedIconConfig,
  type AnimatedIconHandle,
  type Choreography,
  type CustomMotion,
  generateComponent,
} from "@/lib/engine";
import { compileComponent } from "@/test/compile-component";

/**
 * A test choreography on bell's two shapes (0: the clapper, 1: the body):
 * the body swings 10° about its top, then the clapper swings 10° back
 * (0.3 s each, linear, so a reading is never far from its peak).
 */
const SWING: Choreography = {
  parts: {
    clapper: { shapes: [0], pivot: [12, 2] },
    body: { shapes: [1], pivot: [12, 2] },
  },
  steps: [
    [{ part: "body", keyframes: { rotate: [0, 10, 0] }, duration: 0.3, ease: [0, 0, 1, 1] }],
    [{ part: "clapper", keyframes: { rotate: [0, -10, 0] }, duration: 0.3, ease: [0, 0, 1, 1] }],
  ],
  maxIntensity: 1.5,
};

function customConfig(custom: Partial<CustomMotion> = {}): AnimatedIconConfig {
  return {
    ...defaultConfig,
    trigger: "manual",
    layers: [],
    custom: { speed: 1, intensity: 1, loop: false, choreography: SWING, ...custom },
  };
}

async function renderBell(config: AnimatedIconConfig) {
  const icon = getIcon("bell")!;
  const { exports } = compileComponent(await generateComponent({ name: "bell", nodes: icon.nodes, config }));
  const Bell = exports.Bell as ComponentType<{ ref?: Ref<AnimatedIconHandle> }>;
  const ref = createRef<AnimatedIconHandle>();
  const { container } = render(<Bell ref={ref} />);
  const svg = container.querySelector("svg")!;
  const part = (name: string) => svg.querySelector<SVGGElement>(`[data-motion-part="${name}"]`)!;
  return { icon, svg, part, start: () => act(() => ref.current!.start()) };
}

/** The rotation Motion applied to an element, in degrees (0 when none). */
function rotation(el: Element): number {
  const match = ((el as SVGElement).style.transform ?? "").match(/rotate\((-?[\d.e-]+)deg\)/);
  return match ? parseFloat(match[1]) : 0;
}

async function sample<T>(read: () => T, ms: number): Promise<{ t: number; v: T }[]> {
  const readings: { t: number; v: T }[] = [];
  const begin = performance.now();
  const end = begin + ms;
  while (performance.now() < end) {
    readings.push({ t: performance.now() - begin, v: read() });
    await new Promise((resolve) => setTimeout(resolve, 8));
  }
  readings.push({ t: performance.now() - begin, v: read() });
  return readings;
}

const peak = (values: number[]) => Math.max(...values.map(Math.abs));

/** The peak a run reached: within a few frames' sampling of `expected`, never past it. */
function expectPeak(values: number[], expected: number) {
  expect(peak(values)).toBeGreaterThan(expected * 0.85);
  expect(peak(values)).toBeLessThanOrEqual(expected + 1e-9);
}

describe("Engine: choreography", () => {
  it("wraps each named part's shapes in a group that turns about the part's pivot", async () => {
    const { icon, svg, part } = await renderBell(customConfig());

    // The shapes themselves are untouched and in Lucide's order.
    const shapes = [...svg.querySelectorAll("path")];
    expect(shapes.map((s) => s.getAttribute("d"))).toEqual(icon.nodes.map(([, attrs]) => attrs.d));
    expect(part("clapper")).toContainElement(shapes[0]);
    expect(part("body")).toContainElement(shapes[1]);

    // A group turns about the centre of its fill box. A guide that paints
    // nothing, centred on the pivot and larger than the icon, makes that
    // centre the pivot.
    for (const name of ["clapper", "body"]) {
      const group = part(name);
      expect(group.style.transformBox).toBe("fill-box");
      const guide = group.querySelector("[data-pivot]")!;
      expect(guide).toHaveAttribute("fill", "none");
      expect(guide).toHaveAttribute("stroke", "none");
      const [x, y, w, h] = ["x", "y", "width", "height"].map((a) => Number(guide.getAttribute(a)));
      expect([x + w / 2, y + h / 2]).toEqual([12, 2]);
      expect(x).toBeLessThanOrEqual(-24);
      expect(x + w).toBeGreaterThanOrEqual(48);
      expect(y).toBeLessThanOrEqual(-24);
      expect(y + h).toBeGreaterThanOrEqual(48);
    }
  });

  it("plays its steps in order: a step starts once the one before it has finished", async () => {
    const { part, start } = await renderBell(customConfig());

    start();
    const readings = await sample(() => ({ body: rotation(part("body")), clapper: rotation(part("clapper")) }), 900);

    const bodyMoving = readings.filter((r) => r.v.body !== 0);
    const clapperMoving = readings.filter((r) => r.v.clapper !== 0);
    expect(bodyMoving.length).toBeGreaterThan(0);
    expect(clapperMoving.length).toBeGreaterThan(0);
    expect(clapperMoving[0].t).toBeGreaterThanOrEqual(bodyMoving.at(-1)!.t);
    expectPeak(bodyMoving.map((r) => r.v.body), 10);
    expect(Math.min(...clapperMoving.map((r) => r.v.clapper))).toBeLessThan(-8);
  });

  it("scales the amplitude with intensity, never the order or timing", async () => {
    const half = await renderBell(customConfig({ intensity: 0.5 }));
    half.start();
    const readings = await sample(() => rotation(half.part("body")), 400);

    expectPeak(readings.map((r) => r.v), 5);
  });

  it("caps intensity where the choreography would leave the icon's box", async () => {
    const over = await renderBell(customConfig({ intensity: 4 }));
    over.start();
    const readings = await sample(() => rotation(over.part("body")), 400);

    // maxIntensity 1.5: at most 15°, however high intensity is set.
    expectPeak(readings.map((r) => r.v), 15);
  });

  it("scales its timing with speed", async () => {
    const timeToRest = async (speed: number) => {
      const { part, start } = await renderBell(customConfig({ speed }));
      start();
      const readings = await sample(() => rotation(part("clapper")), 900);
      return readings.filter((r) => r.v !== 0).at(-1)!.t;
    };

    const normal = await timeToRest(1);
    const double = await timeToRest(2);
    // Two 0.3 s steps: about 600 ms at speed 1, about 300 ms at speed 2.
    expect(normal).toBeGreaterThan(450);
    expect(double).toBeLessThan(normal * 0.7);
  });

  it("ends on the exact static frame", async () => {
    const { icon, svg, part, start } = await renderBell(customConfig());

    start();
    const readings = await sample(() => rotation(part("body")), 900);

    expect(readings.some((r) => r.v !== 0)).toBe(true);
    for (const name of ["body", "clapper"]) {
      expect(["", "none"]).toContain(part(name).style.transform);
    }
    [...svg.querySelectorAll("path")].forEach((shape, i) => {
      const attrs = Object.fromEntries([...shape.attributes].map((a) => [a.name, a.value]));
      expect(attrs).toEqual(icon.nodes[i][1]);
    });
  });

  it("spins a part whole turns, whatever the intensity, then rests on the static frame", async () => {
    const spin: Choreography = {
      parts: { body: { shapes: [1], pivot: [12, 12] } },
      steps: [[{ part: "body", keyframes: { turn: [0, 1] }, duration: 0.3, ease: [0, 0, 1, 1] }]],
      maxIntensity: 1,
    };
    const { part, start } = await renderBell(customConfig({ choreography: spin, intensity: 0.5 }));

    start();
    const readings = await sample(() => rotation(part("body")), 600);

    // A turn is a turn: intensity scales amplitudes, not how far a wheel goes round.
    expect(Math.max(...readings.map((r) => r.v))).toBeGreaterThan(300);
    expect(Math.max(...readings.map((r) => r.v))).toBeLessThanOrEqual(360);
    expect(["", "none"]).toContain(part("body").style.transform);
  });

  it("loops with a rest beat between cycles", async () => {
    const { part, start } = await renderBell(customConfig({ loop: true, speed: 2 }));

    start();
    const readings = await sample(() => rotation(part("body")), 1600);

    // Moving, then a rest at the static frame, then moving again.
    const firstStop = readings.findIndex((r, i) => i > 0 && readings[i - 1].v !== 0 && r.v === 0);
    expect(firstStop).toBeGreaterThan(0);
    const again = readings.findIndex((r, i) => i > firstStop && r.v !== 0 && readings[i - 1].v === 0);
    expect(again).toBeGreaterThan(firstStop);
    // The clapper's step (about 150 ms) plus the rest beat (about 300 ms).
    expect(readings[again].t - readings[firstStop].t).toBeGreaterThan(250);
  });

  it("draws a part on, then rests on the static shapes (the draw-on fallback)", async () => {
    const draw: Choreography = {
      parts: { icon: { pivot: [12, 12] } },
      steps: [[{ part: "icon", draw: true, stagger: 0.05, duration: 0.2 }]],
      maxIntensity: 1,
    };
    const { icon, svg, start } = await renderBell(customConfig({ choreography: draw }));
    const shapes = [...svg.querySelectorAll("path")];

    start();
    const readings = await sample(() => shapes.map((s) => s.getAttribute("stroke-dasharray")), 500);

    expect(readings.some((r) => r.v.every((dash) => dash !== null))).toBe(true);
    shapes.forEach((shape, i) => {
      const attrs = Object.fromEntries([...shape.attributes].map((a) => [a.name, a.value]));
      expect(attrs).toEqual(icon.nodes[i][1]);
    });
    // A part that only draws needs no group to turn.
    expect(svg.querySelector("[data-motion-part]")).toBeNull();
  });

  describe("under prefers-reduced-motion", () => {
    afterEach(() => vi.unstubAllGlobals());

    it("stays on the static icon", async () => {
      vi.stubGlobal("matchMedia", (query: string) => ({
        matches: query.includes("prefers-reduced-motion: reduce"),
        addEventListener: () => {},
        removeEventListener: () => {},
      }));
      const { part, start } = await renderBell(customConfig());

      start();
      const readings = await sample(() => rotation(part("body")) + rotation(part("clapper")), 300);

      expect(readings.every((r) => r.v === 0)).toBe(true);
    });
  });

  describe("a consumer's out-of-range tuning, through the config prop", () => {
    async function renderOverridden(custom: Partial<CustomMotion>) {
      const icon = getIcon("bell")!;
      const { exports } = compileComponent(
        await generateComponent({ name: "bell", nodes: icon.nodes, config: customConfig() }),
      );
      const Bell = exports.Bell as ComponentType<{ ref?: Ref<AnimatedIconHandle>; config?: object }>;
      const ref = createRef<AnimatedIconHandle>();
      const { container } = render(<Bell ref={ref} config={{ custom }} />);
      const part = (name: string) => container.querySelector<SVGGElement>(`[data-motion-part="${name}"]`)!;
      return { part, start: () => act(() => ref.current!.start()) };
    }

    it("plays speed 0 at the slowest speed (0.25), not forever", async () => {
      const { part, start } = await renderOverridden({ speed: 0 });
      start();
      const readings = await sample(() => rotation(part("body")), 400);

      // At 0.25 the body's 0.3 s swing takes 1.2 s: linear, so about 6.7° after 400 ms.
      const last = readings.at(-1)!.v;
      expect(last).toBeGreaterThan(4);
      expect(last).toBeLessThan(9);
    });

    it("plays a huge speed at the fastest speed (3)", async () => {
      const { part, start } = await renderOverridden({ speed: 1000 });
      start();
      const readings = await sample(() => rotation(part("clapper")), 500);

      // Two 0.3 s steps at speed 3: the clapper is still swinging after 150 ms.
      expect(readings.filter((r) => r.v !== 0).at(-1)!.t).toBeGreaterThan(150);
    });

    it("plays intensity 0 at the lowest intensity (0.25)", async () => {
      const { part, start } = await renderOverridden({ intensity: 0 });
      start();
      const readings = await sample(() => rotation(part("body")), 400);

      expectPeak(readings.map((r) => r.v), 2.5);
    });
  });

  it("is overridden key by key through the config prop, like style", async () => {
    const icon = getIcon("bell")!;
    const { exports } = compileComponent(
      await generateComponent({ name: "bell", nodes: icon.nodes, config: customConfig() }),
    );
    const Bell = exports.Bell as ComponentType<{ ref?: Ref<AnimatedIconHandle>; config?: object }>;
    const ref = createRef<AnimatedIconHandle>();
    const { container } = render(<Bell ref={ref} config={{ custom: { intensity: 0.5 } }} />);
    const body = container.querySelector('[data-motion-part="body"]')!;

    act(() => ref.current!.start());
    const readings = await sample(() => rotation(body), 400);

    expectPeak(readings.map((r) => r.v), 5);
  });
});
