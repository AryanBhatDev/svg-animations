// Engine seam: stacked layers. Every test drives a *generated* component
// (compiled from the source a developer would copy) and observes what Motion
// does to the rendered SVG.
import { act, render } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createRef, type ComponentType, type Ref } from "react";
import { describe, expect, it } from "vitest";
import { getIcon } from "@/lib/catalog";
import { type AnimatedIconConfig, type AnimationLayer, defaultConfig, defaultLayer } from "@/lib/config";
import { AnimatedIcon, type AnimatedIconHandle, generateComponent } from "@/lib/engine";
import { compileComponent } from "@/test/compile-component";

const SHAPES = "path, circle, rect, line, ellipse, polyline, polygon";

type Pose = { rotate: number; scale: number; x: number; y: number };

function ownPose(el: Element): Pose {
  const transform = (el as SVGElement).style?.transform ?? "";
  const num = (fn: string) => {
    const match = transform.match(new RegExp(`${fn}\\((-?[\\d.e-]+)`));
    return match ? parseFloat(match[1]) : undefined;
  };
  return { rotate: num("rotate") ?? 0, scale: num("scale") ?? 1, x: num("translateX") ?? 0, y: num("translateY") ?? 0 };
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

/** A linear tween of `duration` seconds. */
function linear(duration: number): AnimationLayer["transition"] {
  return { type: "tween", duration, ease: [0, 0, 1, 1] };
}

function layer(overrides: Partial<AnimationLayer>): AnimationLayer {
  return { ...defaultLayer, target: "whole", stagger: 0, start: "together", transition: linear(0.2), ...overrides };
}

async function renderIcon(name: string, config: Partial<AnimatedIconConfig>) {
  const icon = getIcon(name)!;
  const source = await generateComponent({ name, nodes: icon.nodes, config: { ...defaultConfig, ...config } });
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

describe("Engine: stacked transforms", () => {
  it.each(["whole", "parts"] as const)(
    "composes two rotate layers targeting %s instead of one overriding the other",
    async (target) => {
      const turn = layer({ preset: "rotate", target, transition: linear(0.3) });
      const { shapes, start } = await renderIcon("database", { layers: [turn, turn] });

      start();
      const readings = await sample(() => shapes.map((s) => pose(s).rotate), 450);

      // Two half turns at once add up to a full turn; an override would stop at 180.
      expect(readings.some((r) => r.every((angle) => angle > 300 && angle < 720))).toBe(true);
      expect(readings.at(-1)).toEqual(shapes.map(() => 720));
    },
  );
});

describe("Engine: sequencing layers", () => {
  /** A linear quarter-second full turn of the icon, then a pop. */
  async function renderTurnThenPop(start: AnimationLayer["start"], config: Partial<AnimatedIconConfig> = {}) {
    const icon = await renderIcon("bell", {
      layers: [
        layer({ preset: "rotate", transition: linear(0.25) }),
        layer({ preset: "pop", start, transition: linear(0.25) }),
      ],
      ...config,
    });
    return { ...icon, read: () => pose(icon.shapes[0]) };
  }

  it("starts a layer set to 'together' at the same time as the previous one", async () => {
    const { start, read } = await renderTurnThenPop("together");

    start();
    const readings = await sample(read, 400);

    expect(readings.some((p) => p.rotate > 0 && p.rotate < 360 && p.scale < 1)).toBe(true);
  });

  it("starts a layer set to 'after' once the previous one completes", async () => {
    const { start, read } = await renderTurnThenPop("after");

    start();
    const readings = await sample(read, 700);

    const turning = readings.filter((p) => p.rotate < 360);
    expect(turning.some((p) => p.rotate > 0)).toBe(true);
    expect(turning.every((p) => p.scale === 1)).toBe(true);
    expect(readings.some((p) => p.rotate === 360 && p.scale < 0.9)).toBe(true);
    expect(readings.at(-1)).toEqual({ rotate: 360, scale: 1, x: 0, y: 0 });
  });

  it("starts a 'together' layer with the 'after' layer before it", async () => {
    const { shapes, start } = await renderIcon("bell", {
      layers: [
        layer({ preset: "rotate", transition: linear(0.25) }),
        layer({ preset: "pop", start: "after", transition: linear(0.25) }),
        layer({ preset: "float", start: "together", transition: linear(0.25) }),
      ],
    });

    start();
    const readings = await sample(() => pose(shapes[0]), 700);

    expect(readings.filter((p) => p.rotate < 360).every((p) => p.y === 0)).toBe(true);
    expect(readings.some((p) => p.scale < 1 && p.y < 0)).toBe(true);
  });

  it("plays the whole sequence from a single trigger", async () => {
    const { svg, read } = await renderTurnThenPop("after", { trigger: "hover" });

    await userEvent.hover(svg);
    const readings = await sample(read, 700);

    expect(readings.some((p) => p.rotate > 0 && p.rotate < 360)).toBe(true);
    expect(readings.some((p) => p.rotate === 360 && p.scale < 0.9)).toBe(true);
  });

  it("never starts the layers still waiting when stopped", async () => {
    const { start, stop, read } = await renderTurnThenPop("after");

    start();
    await sample(read, 100);
    stop();
    const readings = await sample(read, 500);

    expect(readings.every((p) => p.scale === 1)).toBe(true);
  });

  it("loops the whole sequence, not just the first layer", async () => {
    const { start, stop, read } = await renderTurnThenPop("after", { trigger: "loop" });

    start();
    const readings = await sample(read, 1100);
    stop();

    const restarts = readings.filter((p, i) => i > 0 && p.rotate < readings[i - 1].rotate - 1).length;
    expect(restarts).toBeGreaterThanOrEqual(1);
    // Each turn waits for the pop before it: the icon never turns and pops at once.
    expect(readings.every((p) => p.rotate === 360 || p.rotate === 0 || p.scale === 1)).toBe(true);
  });
});

describe("Engine: stacked layers in the exported code", () => {
  it("renders the same nested groups in the playground as the exported component", async () => {
    const icon = getIcon("inbox")!;
    const config: AnimatedIconConfig = {
      ...defaultConfig,
      layers: [
        layer({ preset: "draw", target: "parts", stagger: 0.1 }),
        layer({ preset: "wiggle", target: "parts", start: "after" }),
        layer({ preset: "pop", target: "whole" }),
      ],
    };
    const source = await generateComponent({ name: "inbox", nodes: icon.nodes, config });
    const { exports } = compileComponent(source);
    const Inbox = exports.Inbox as ComponentType;

    const exported = render(<Inbox />).container;
    const preview = render(<AnimatedIcon nodes={icon.nodes} defaults={config} />).container;

    expect(preview.innerHTML).toBe(exported.innerHTML);
    expect(exports.InboxConfig).toEqual(config);
  });
});
