// The family rules, played: one icon of each family, as its *generated*
// Custom component (what the registry installs), moves when started and
// then rests on exactly the static icon, every shape whole throughout
// (only a check mark is ever drawn).
import { act, cleanup, render } from "@testing-library/react";
import { createRef, type ComponentType, type Ref } from "react";
import { afterEach, describe, expect, it } from "vitest";
import { getAllIcons, getIcon } from "@/lib/catalog";
import { customConfig } from "@/lib/custom";
import { FAMILIES, resolveFamily } from "@/lib/custom/families";
import { HAND_MADE } from "@/lib/custom/hand-made";
import { type AnimatedIconHandle, generateComponent } from "@/lib/engine";
import { compileComponent } from "@/test/compile-component";

/** The first icon each family takes. */
const ONE_EACH = FAMILIES.map((family) => {
  const icon = getAllIcons().find(
    (i) => !Object.hasOwn(HAND_MADE, i.name) && resolveFamily(i.name, i.nodes)?.family.id === family.id,
  );
  return [family.id, icon!.name] as const;
});

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const attrsOf = (shape: Element) => Object.fromEntries([...shape.attributes].map((a) => [a.name, a.value]));

afterEach(cleanup);

describe.each(ONE_EACH)("%s, played on %s", (id, name) => {
  it("moves, keeps every shape whole (unless it writes a check), and rests on the exact static frame", async () => {
    const icon = getIcon(name)!;
    const base = customConfig(name, icon.nodes);
    const config = { ...base, trigger: "manual" as const, custom: { ...base.custom!, speed: 3 } };
    const { exports } = compileComponent(await generateComponent({ name, nodes: icon.nodes, config }));
    const [, Icon] = Object.entries(exports).find(([key]) => !key.endsWith("Config")) as [
      string,
      ComponentType<{ ref?: Ref<AnimatedIconHandle> }>,
    ];
    const ref = createRef<AnimatedIconHandle>();
    const { container } = render(<Icon ref={ref} />);
    const svg = container.querySelector("svg")!;
    const shapes = [...svg.querySelectorAll("path, circle, ellipse, line, polygon, polyline, rect:not([data-pivot])")];
    const moving = () =>
      [...svg.querySelectorAll<SVGGElement>("[data-motion-part]")].some((g) => !["", "none"].includes(g.style.transform)) ||
      shapes.some((s) => s.hasAttribute("stroke-dasharray"));

    act(() => ref.current!.start());
    let moved = false;
    for (let t = 0; t < 700; t += 10) {
      moved ||= moving();
      if (id !== "check") expect(shapes.some((s) => s.hasAttribute("stroke-dasharray"))).toBe(false);
      await wait(10);
    }
    expect(moved).toBe(true);
    expect(moving()).toBe(false);
    shapes.forEach((shape, i) => expect(attrsOf(shape)).toEqual(icon.nodes[i][1]));
  });
});
