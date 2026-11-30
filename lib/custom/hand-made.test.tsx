// The hand-made batch, played: each icon's *generated* Custom component (what
// the registry installs) moves when started, then rests on exactly the static
// icon, and stays static for a visitor who prefers reduced motion.
import { act, cleanup, render } from "@testing-library/react";
import { createRef, type ComponentType, type Ref } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { getIcon } from "@/lib/catalog";
import { type Choreography } from "@/lib/config";
import { customConfig, WHOLE_ICON } from "@/lib/custom";
import { HAND_MADE } from "@/lib/custom/hand-made";
import { type AnimatedIconHandle, generateComponent } from "@/lib/engine";
import { compileComponent } from "@/test/compile-component";

async function renderIcon(name: string, speed = 3, choreography?: Choreography) {
  const icon = getIcon(name)!;
  const base = customConfig(name);
  const custom = { ...base.custom!, speed, ...(choreography && { choreography }) };
  const config = { ...base, trigger: "manual" as const, custom };
  const { exports } = compileComponent(await generateComponent({ name, nodes: icon.nodes, config }));
  // The component, beside its exported config (`<Name>Config`).
  const [, Icon] = Object.entries(exports).find(([key]) => !key.endsWith("Config")) as [
    string,
    ComponentType<{ ref?: Ref<AnimatedIconHandle> }>,
  ];
  const ref = createRef<AnimatedIconHandle>();
  const { container } = render(<Icon ref={ref} />);
  const svg = container.querySelector("svg")!;
  const shapes = [...svg.querySelectorAll("path, circle, ellipse, line, polygon, polyline, rect:not([data-pivot])")];
  return { icon, svg, shapes, start: () => act(() => ref.current!.start()) };
}

/** Whether anything is off its static frame: a part moved, or a shape mid-draw. */
const moving = (svg: SVGSVGElement, shapes: Element[]) =>
  [...svg.querySelectorAll<SVGGElement>("[data-motion-part]")].some(
    (g) => !["", "none"].includes(g.style.transform),
  ) || shapes.some((s) => s.hasAttribute("stroke-dasharray"));

const attrsOf = (shape: Element) => Object.fromEntries([...shape.attributes].map((a) => [a.name, a.value]));

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe.each(Object.keys(HAND_MADE))("%s, played", (name) => {
  it("moves, then rests on the exact static frame", async () => {
    const { icon, svg, shapes, start } = await renderIcon(name);

    start();
    let moved = false;
    for (let t = 0; t < 700; t += 10) {
      moved ||= moving(svg, shapes);
      await wait(10);
    }

    expect(moved).toBe(true);
    expect(moving(svg, shapes)).toBe(false);
    shapes.forEach((shape, i) => expect(attrsOf(shape)).toEqual(icon.nodes[i][1]));
  });

  it("stays static under prefers-reduced-motion", async () => {
    vi.stubGlobal("matchMedia", (query: string) => ({
      matches: query.includes("prefers-reduced-motion: reduce"),
      addEventListener: () => {},
      removeEventListener: () => {},
    }));
    const { svg, shapes, start } = await renderIcon(name);

    start();
    for (let t = 0; t < 150; t += 10) {
      expect(moving(svg, shapes)).toBe(false);
      await wait(10);
    }
  });
});

describe.each(Object.keys(WHOLE_ICON) as (keyof typeof WHOLE_ICON)[])("the whole-icon %s, played", (fallback) => {
  it.each(["rocket", "a-arrow-down", "settings"])("moves %s as one piece, then rests on the exact static frame", async (name) => {
    const { icon, svg, shapes, start } = await renderIcon(name, 1, WHOLE_ICON[fallback]);

    start();
    let moved = false;
    for (let t = 0; t < 900; t += 10) {
      moved ||= moving(svg, shapes);
      // Never drawn: every shape is whole on every frame.
      expect(shapes.some((s) => s.hasAttribute("stroke-dasharray"))).toBe(false);
      await wait(10);
    }

    expect(moved).toBe(true);
    expect(moving(svg, shapes)).toBe(false);
    shapes.forEach((shape, i) => expect(attrsOf(shape)).toEqual(icon.nodes[i][1]));
  });
});
