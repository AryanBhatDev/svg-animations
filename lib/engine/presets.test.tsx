// Engine seam: presets and timing. Every test drives a *generated* component
// (compiled from the source a developer would copy) and observes what Motion
// does to the rendered SVG.
import { act, render } from "@testing-library/react";
import { createRef, type ComponentType, type Ref } from "react";
import { describe, expect, it } from "vitest";
import { getIcon } from "@/lib/catalog";
import { type AnimationLayer, defaultConfig, defaultLayer, type LayerTransition } from "@/lib/config";
import { AnimatedIcon, type AnimatedIconHandle, generateComponent } from "@/lib/engine";
import { compileComponent } from "@/test/compile-component";
import { typecheck } from "@/test/typecheck";

const SHAPES = "path, circle, rect, line, ellipse, polyline, polygon";

/** A short linear tween: long enough that a loaded test machine still paints every keyframe. */
const QUICK: LayerTransition & { type: "tween" } = { type: "tween", duration: 0.3, ease: [0, 0, 1, 1] };

type Pose = { rotate: number; scale: number; x: number; y: number };

/** The transform Motion applied to one element (identity if none). */
function ownPose(el: Element): Pose {
  const transform = (el as SVGElement).style?.transform ?? "";
  const num = (fn: string) => {
    const match = transform.match(new RegExp(`${fn}\\((-?[\\d.e-]+)`));
    return match ? parseFloat(match[1]) : undefined;
  };
  return {
    rotate: num("rotate") ?? 0,
    scale: num("scale") ?? 1,
    x: num("translateX") ?? 0,
    y: num("translateY") ?? 0,
  };
}

/** Where a shape ends up: its own transform composed with every group above it. */
function pose(shape: Element): Pose {
  const total: Pose = { rotate: 0, scale: 1, x: 0, y: 0 };
  for (let el: Element | null = shape; el && el.tagName !== "svg"; el = el.parentElement) {
    const p = ownPose(el);
    total.rotate += p.rotate;
    total.scale *= p.scale;
    total.x += p.x;
    total.y += p.y;
  }
  return total;
}

async function renderIcon(name: string, layer: Partial<AnimationLayer>) {
  const icon = getIcon(name)!;
  const config = { ...defaultConfig, layers: [{ ...defaultLayer, transition: QUICK, ...layer }] };
  const source = await generateComponent({ name, nodes: icon.nodes, config });
  const { exports } = compileComponent(source);
  const Component = Object.values(exports).find(
    (value) => typeof value === "object" && value !== null && "$$typeof" in value,
  ) as ComponentType<{ ref?: Ref<AnimatedIconHandle> }>;

  const ref = createRef<AnimatedIconHandle>();
  const { container } = render(<Component ref={ref} />);
  const svg = container.querySelector("svg")!;
  const shapes = [...svg.querySelectorAll(SHAPES)];
  return {
    svg,
    shapes,
    start: () => act(() => ref.current!.start()),
    stop: () => act(() => ref.current!.stop()),
  };
}

/** Samples `read` every few milliseconds for `ms`, returning every reading. */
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

// Between them these icons use every SVG element type Lucide ships:
// path, circle, rect, line, ellipse, polyline and polygon.
const REPRESENTATIVE_ICONS = ["bell", "circle", "square", "badge-info", "database", "inbox", "navigation"];

/** How much of a shape's stroke is drawn, 0..1, read from its dash pattern. */
function drawn(el: Element): number {
  const dash = el.getAttribute("stroke-dasharray");
  return dash === null ? 1 : parseFloat(dash);
}

function opacity(el: Element): number {
  const value = (el as SVGElement).style.opacity;
  return value === "" ? 1 : parseFloat(value);
}

/**
 * What each preset visibly does to a shape during a run, and the resting
 * state it must return to. `during` must hold for at least one reading.
 */
const PRESET_BEHAVIOUR: Record<
  AnimationLayer["preset"],
  { read: (el: Element) => number; during: (readings: number[]) => boolean; rest: number }
> = {
  draw: { read: drawn, during: (r) => r.some((v) => v < 0.5), rest: 1 },
  // Fading never touches the stroke: a dashed (drawn) shape reads as NaN.
  fade: { read: (el) => (drawn(el) === 1 ? opacity(el) : NaN), during: (r) => r.some((v) => v < 0.5), rest: 1 },
  rotate: { read: (el) => pose(el).rotate % 360, during: (r) => r.some((v) => v > 90 && v < 270), rest: 0 },
  pop: { read: (el) => pose(el).scale, during: (r) => r.some((v) => v < 0.5), rest: 1 },
  pulse: { read: (el) => pose(el).scale, during: (r) => r.some((v) => v > 1.05), rest: 1 },
  bounce: { read: (el) => pose(el).y, during: (r) => r.some((v) => v < -2), rest: 0 },
  float: { read: (el) => pose(el).y, during: (r) => r.some((v) => v < -1), rest: 0 },
  shake: { read: (el) => pose(el).x, during: (r) => r.some((v) => v < -0.5) && r.some((v) => v > 0.5), rest: 0 },
  wiggle: { read: (el) => pose(el).rotate, during: (r) => r.some((v) => v < -5) && r.some((v) => v > 5), rest: 0 },
};
const PRESETS = Object.keys(PRESET_BEHAVIOUR) as AnimationLayer["preset"][];

describe("Engine: presets", () => {
  describe.each(PRESETS)("%s", (preset) => {
    const { read, during, rest } = PRESET_BEHAVIOUR[preset];

    it.each(REPRESENTATIVE_ICONS)("animates every part of %s and returns it to rest", async (name) => {
      const { shapes, start } = await renderIcon(name, { preset, target: "parts", stagger: 0 });

      start();
      const readings = await sample(() => shapes.map(read), 450);

      shapes.forEach((_, i) => {
        expect(during(readings.map((r) => r[i]))).toBe(true);
        expect(readings.at(-1)![i]).toBeCloseTo(rest, 3);
      });
    });

    it("moves the whole icon as one piece, ignoring stagger", async () => {
      const { shapes, start } = await renderIcon("database", { preset, target: "whole", stagger: 0.1 });

      start();
      const readings = await sample(() => ({ values: shapes.map(read), own: shapes.map(ownPose) }), 450);

      expect(during(readings.map((r) => r.values[0]))).toBe(true);
      for (const { values, own } of readings) {
        expect(new Set(values).size).toBe(1);
        // Transforms belong to the icon's group, not to individual shapes.
        for (const p of own) expect(p).toEqual({ rotate: 0, scale: 1, x: 0, y: 0 });
      }
      expect(readings.at(-1)!.values[0]).toBeCloseTo(rest, 3);
    });
  });
});

describe("Engine: timing", () => {
  const SPRING: LayerTransition = { type: "spring", bounce: 0.4, visualDuration: 0.15 };

  it.each(PRESETS)("plays %s on a spring and settles at rest", async (preset) => {
    const { read, rest } = PRESET_BEHAVIOUR[preset];
    // On a spring, shake and wiggle are a kick in their first direction; the
    // bounce, not the preset, decides how far they swing back.
    const during =
      preset === "shake"
        ? (r: number[]) => r.some((v) => v < -1)
        : preset === "wiggle"
          ? (r: number[]) => r.some((v) => v < -8)
          : PRESET_BEHAVIOUR[preset].during;
    const { shapes, start } = await renderIcon("bell", { preset, target: "whole", transition: SPRING });

    start();
    const readings = await sample(() => read(shapes[0]), 700);

    expect(during(readings)).toBe(true);
    expect(readings.at(-1)!).toBeCloseTo(rest, 2);
  });

  /** A quick linear full turn of the whole icon, so the angle tells the time. */
  async function renderTurn(layer: Partial<AnimationLayer>) {
    const icon = await renderIcon("bell", {
      preset: "rotate",
      target: "whole",
      transition: { ...QUICK, duration: 0.15 },
      ...layer,
    });
    return { ...icon, angle: () => pose(icon.shapes[0]).rotate };
  }

  /** How many times the turn started over (the angle dropped back). */
  function restarts(angles: number[]) {
    return angles.filter((angle, i) => i > 0 && angle < angles[i - 1] - 1).length;
  }

  it("waits for the delay before moving", async () => {
    const { start, angle } = await renderTurn({ delay: 0.2 });

    start();
    const early = await sample(angle, 150);
    const later = await sample(angle, 200);

    expect(early.every((a) => a === 0)).toBe(true);
    expect(later.some((a) => a > 0 && a < 360)).toBe(true);
  });

  it("plays once more for each repeat, then stops", async () => {
    const { start, angle } = await renderTurn({ repeat: 2 });

    start();
    const angles = await sample(angle, 800);

    expect(restarts(angles)).toBe(2);
    expect(angles.at(-1)! % 360).toBe(0);
  });

  it("holds between repeats for the repeat delay", async () => {
    const { start, angle } = await renderTurn({ repeat: 1, repeatDelay: 0.2 });

    start();
    const readings = await sample(() => ({ t: performance.now(), a: angle() }), 800);

    const restart = readings.findIndex((r, i) => i > 0 && r.a < readings[i - 1].a - 1);
    expect(restart).toBeGreaterThan(0);
    const firstEnd = readings.findIndex((r) => r.a === 360);
    expect(readings[restart].t - readings[firstEnd].t).toBeGreaterThanOrEqual(150);
  });

  it("repeats forever until stopped", async () => {
    const { start, stop, angle } = await renderTurn({ repeat: Infinity });

    start();
    const angles = await sample(angle, 700);
    expect(restarts(angles)).toBeGreaterThanOrEqual(3);

    stop();
    // Motion paints the frame it had already computed, then nothing more.
    const stopped = (await sample(angle, 100)).slice(3);
    expect(new Set(stopped).size).toBe(1);
  });
});

describe("Engine: targeting parts", () => {
  it("cascades a transform across the parts, one after another", async () => {
    const { shapes, start } = await renderIcon("database", {
      preset: "pulse",
      target: "parts",
      stagger: 0.1,
      transition: { ...QUICK, duration: 0.2 },
    });

    start();
    const readings = await sample(() => shapes.map((s) => pose(s).scale), 600);

    const firstSwell = (i: number) => readings.findIndex((r) => r[i] > 1.01);
    expect(firstSwell(0)).toBeGreaterThanOrEqual(0);
    expect(firstSwell(1)).toBeGreaterThan(firstSwell(0));
    expect(firstSwell(2)).toBeGreaterThan(firstSwell(1));
    expect(readings.at(-1)).toEqual([1, 1, 1]);
  });
});

describe("Engine: preview matches export", () => {
  const CASES: Partial<AnimationLayer>[] = [
    { preset: "wiggle", target: "whole", transition: { type: "spring", bounce: 0.5, visualDuration: 0.4 } },
    { preset: "float", target: "parts", stagger: 0.2, repeat: Infinity, repeatDelay: 1 },
  ];

  it.each(CASES)("renders the same markup in the playground as the exported component (%o)", async (layer) => {
    const icon = getIcon("inbox")!;
    const config = { ...defaultConfig, layers: [{ ...defaultLayer, ...layer }] };
    const { exports } = compileComponent(await generateComponent({ name: "inbox", nodes: icon.nodes, config }));
    const Inbox = exports.Inbox as ComponentType;

    const exported = render(<Inbox />).container.innerHTML;
    const preview = render(<AnimatedIcon nodes={icon.nodes} defaults={config} />).container.innerHTML;

    expect(preview).toBe(exported);
  });

  it("exports spring timing and endless repeats as valid, strictly typed TypeScript", async () => {
    const icon = getIcon("navigation")!;
    const config = {
      ...defaultConfig,
      layers: [{ ...defaultLayer, ...CASES[0], repeat: Infinity }],
    };
    const source = await generateComponent({ name: "navigation", nodes: icon.nodes, config });

    expect(typecheck(source)).toEqual([]);
    expect(compileComponent(source).exports.NavigationConfig).toEqual(config);
  }, 30_000);
});
