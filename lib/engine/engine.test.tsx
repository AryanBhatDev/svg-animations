import { act, render, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { type ComponentType, createRef } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getIcon } from "@/lib/catalog";
import { type AnimatedIconConfig, defaultConfig } from "@/lib/config";
import { type AnimatedIconHandle, generateComponent } from "@/lib/engine";
import { compileComponent } from "@/test/compile-component";
import { typecheck } from "@/test/typecheck";

// Between them these icons use every SVG element type Lucide ships:
// path, circle, rect, line, ellipse, polyline and polygon.
const REPRESENTATIVE_ICONS = ["bell", "circle", "square", "badge-info", "database", "inbox", "navigation"];

function moduleSpecifiers(source: string): string[] {
  return [...source.matchAll(/^\s*import\s[^;]*?from\s+["']([^"']+)["']/gm)].map((m) => m[1]);
}

/** How much of a shape's stroke is drawn, 0..1, read from its dash pattern. */
function drawn(el: Element): number {
  const dash = el.getAttribute("stroke-dasharray");
  if (dash === null) return 0;
  return parseFloat(dash);
}

function compileIcon(name: string) {
  const icon = getIcon(name)!;
  const source = generateComponent({ name, nodes: icon.nodes, config: defaultConfig });
  const { exports } = compileComponent(source);
  return { icon, source, exports };
}

describe("Engine: generated component", () => {
  it.each(REPRESENTATIVE_ICONS)("renders %s's real Lucide shapes as SVG", (name) => {
    const { icon, exports } = compileIcon(name);
    const Component = Object.values(exports).find(
      (value) => typeof value === "function" || (typeof value === "object" && value && "$$typeof" in value),
    ) as ComponentType;

    const { container } = render(<Component />);
    const svg = container.querySelector("svg")!;

    expect(svg).toHaveAttribute("viewBox", "0 0 24 24");
    expect(svg).toHaveAttribute("width", "24");
    expect(svg).toHaveAttribute("height", "24");
    expect(svg).toHaveAttribute("fill", "none");
    expect(svg).toHaveAttribute("stroke", "currentColor");
    expect(svg).toHaveAttribute("stroke-width", "2");
    expect(svg).toHaveAttribute("stroke-linecap", "round");
    expect(svg).toHaveAttribute("stroke-linejoin", "round");

    const shapes = [...svg.querySelectorAll("path, circle, rect, line, ellipse, polyline, polygon")];
    expect(shapes.map((el) => el.tagName)).toEqual(icon.nodes.map(([tag]) => tag));
    shapes.forEach((el, i) => {
      for (const [attr, value] of Object.entries(icon.nodes[i][1])) {
        expect(el).toHaveAttribute(attr, String(value));
      }
    });
  });

  it("draws its parts on, one after another, when hovered", async () => {
    const { exports } = compileIcon("database");
    const Database = exports.Database as ComponentType;
    const { container } = render(<Database />);
    const svg = container.querySelector("svg")!;
    const [first, second, third] = [...svg.querySelectorAll("ellipse, path")];

    // At rest the icon is fully visible: nothing is dashed out.
    expect(first).not.toHaveAttribute("stroke-dasharray");

    await userEvent.hover(svg);

    await waitFor(() => expect(drawn(first)).toBeGreaterThan(0));
    expect(drawn(first)).toBeGreaterThan(drawn(second));
    expect(drawn(second)).toBeGreaterThanOrEqual(drawn(third));
    await waitFor(() => expect(drawn(third)).toBe(1), { timeout: 2000 });
  });

  describe("applies the configured style", () => {
    function renderStyled(style: Partial<AnimatedIconConfig["style"]>) {
      const icon = getIcon("bell")!;
      const config = { ...defaultConfig, style: { ...defaultConfig.style, ...style } };
      const { exports } = compileComponent(generateComponent({ name: "bell", nodes: icon.nodes, config }));
      const Bell = exports.Bell as ComponentType;
      return render(<Bell />).container.querySelector("svg")!;
    }

    it("renders at the configured size", () => {
      const svg = renderStyled({ size: 48 });
      expect(svg).toHaveAttribute("width", "48");
      expect(svg).toHaveAttribute("height", "48");
    });

    it("uses the configured stroke width", () => {
      expect(renderStyled({ strokeWidth: 1.5 })).toHaveAttribute("stroke-width", "1.5");
    });

    it("keeps the stroke visually constant with absolute stroke width", () => {
      // Lucide's rule: a 2px stroke on a 48px icon is drawn at 1 viewBox unit.
      expect(renderStyled({ size: 48, strokeWidth: 2, absoluteStrokeWidth: true })).toHaveAttribute(
        "stroke-width",
        "1",
      );
      expect(renderStyled({ size: 48, strokeWidth: 2, absoluteStrokeWidth: false })).toHaveAttribute(
        "stroke-width",
        "2",
      );
    });

    it("strokes with the configured colour, or currentColor", () => {
      expect(renderStyled({ color: "#ff3366" })).toHaveAttribute("stroke", "#ff3366");
      expect(renderStyled({ color: "currentColor" })).toHaveAttribute("stroke", "currentColor");
    });

    it("exports the configured style as the component's defaults", () => {
      const icon = getIcon("bell")!;
      const style = { size: 32, strokeWidth: 1, absoluteStrokeWidth: true, color: "#123456" };
      const { exports } = compileComponent(
        generateComponent({ name: "bell", nodes: icon.nodes, config: { ...defaultConfig, style } }),
      );
      expect(exports.BellConfig).toHaveProperty("style", style);
    });
  });

  it("inlines real SVG markup and imports only motion (and React)", () => {
    const { source } = compileIcon("bell");

    expect(source).toContain('d="M10.268 21a2 2 0 0 0 3.464 0"');
    expect(new Set(moduleSpecifiers(source))).toEqual(new Set(["react", "motion/react"]));
    expect(source).not.toMatch(/dialkit|lucide-react/);
  });

  it("is valid, strictly typed TypeScript", () => {
    const { source } = compileIcon("badge-info");
    expect(typecheck(source)).toEqual([]);
  }, 30_000);

  it("names the component after the icon and credits Lucide", () => {
    const { source, exports } = compileIcon("alarm-clock-check");

    expect(exports).toHaveProperty("AlarmClockCheck");
    expect(exports).toHaveProperty("AlarmClockCheckConfig", defaultConfig);
    expect(source).toMatch(/Lucide/);
    expect(source).toMatch(/ISC/);
  });
});

describe("Engine: triggers", () => {
  function renderWith(config: Partial<AnimatedIconConfig>, props: Record<string, unknown> = {}) {
    const icon = getIcon("database")!;
    const source = generateComponent({
      name: "database",
      nodes: icon.nodes,
      config: { ...defaultConfig, ...config },
    });
    const Database = compileComponent(source).exports.Database as ComponentType<Record<string, unknown>>;
    const ref = createRef<AnimatedIconHandle>();
    const { container } = render(<Database ref={ref} {...props} />);
    const svg = container.querySelector("svg")!;
    const first = svg.querySelector("ellipse")!;
    return { svg, first, ref };
  }

  /** Waits long enough for any animation that was going to start to have started. */
  const settle = () => new Promise((resolve) => setTimeout(resolve, 100));

  it("click: draws on when clicked, not when hovered", async () => {
    const { svg, first } = renderWith({ trigger: "click" });

    await userEvent.hover(svg);
    await settle();
    expect(first).not.toHaveAttribute("stroke-dasharray");

    await userEvent.click(svg);
    await waitFor(() => expect(drawn(first)).toBeGreaterThan(0));
  });

  it("mount: draws on as soon as it mounts", async () => {
    const { first } = renderWith({ trigger: "mount" });
    await waitFor(() => expect(drawn(first)).toBeGreaterThan(0));
    await waitFor(() => expect(drawn(first)).toBe(1), { timeout: 2000 });
  });

  it("loop: starts on its own and plays again each time it finishes", async () => {
    const quick: AnimatedIconConfig["layers"] = [
      { ...defaultConfig.layers[0], stagger: 0, transition: { type: "tween", duration: 0.15, ease: [0, 0, 1, 1] } },
    ];
    const { first } = renderWith({ trigger: "loop", layers: quick });

    await waitFor(() => expect(drawn(first)).toBeGreaterThan(0.5));
    // Once a pass finishes, the next one starts over from undrawn.
    await waitFor(() => expect(drawn(first)).toBeLessThan(0.5), { timeout: 1000 });
    await waitFor(() => expect(drawn(first)).toBeGreaterThan(0.5), { timeout: 1000 });
  });

  it("manual: does nothing on its own; ref.start() plays and ref.stop() halts it", async () => {
    const { svg, first, ref } = renderWith({ trigger: "manual" });

    await userEvent.hover(svg);
    await userEvent.click(svg);
    await settle();
    expect(first).not.toHaveAttribute("stroke-dasharray");

    act(() => ref.current!.start());
    await waitFor(() => expect(drawn(first)).toBeGreaterThan(0));

    act(() => ref.current!.stop());
    await settle(); // let the last frame render
    const halted = drawn(first);
    expect(halted).toBeLessThan(1);
    await settle();
    expect(drawn(first)).toBe(halted);
  });

  it("ref.start() replays a one-shot trigger from the beginning", async () => {
    const { first, ref } = renderWith({ trigger: "mount" });
    await waitFor(() => expect(drawn(first)).toBe(1), { timeout: 2000 });

    act(() => ref.current!.start());
    await waitFor(() => expect(drawn(first)).toBeLessThan(1));
    await waitFor(() => expect(drawn(first)).toBe(1), { timeout: 2000 });
  });

  it("ref.stop() ends a loop", async () => {
    const quick: AnimatedIconConfig["layers"] = [
      { ...defaultConfig.layers[0], stagger: 0, transition: { type: "tween", duration: 0.15, ease: [0, 0, 1, 1] } },
    ];
    const { first, ref } = renderWith({ trigger: "loop", layers: quick });
    await waitFor(() => expect(drawn(first)).toBeGreaterThan(0));

    act(() => ref.current!.stop());
    await settle();
    const halted = drawn(first);
    await new Promise((resolve) => setTimeout(resolve, 400));
    expect(drawn(first)).toBe(halted);
  });

  describe("under prefers-reduced-motion", () => {
    beforeEach(() => {
      vi.stubGlobal("matchMedia", (query: string) => ({
        matches: query.includes("prefers-reduced-motion: reduce"),
        media: query,
        addEventListener: () => {},
        removeEventListener: () => {},
      }));
    });
    afterEach(() => vi.unstubAllGlobals());

    it.each(["mount", "loop"] as const)("%s: shows the final state without animating", async (trigger) => {
      const { first } = renderWith({ trigger });
      await settle();
      expect(first).not.toHaveAttribute("stroke-dasharray");
      expect(first).not.toHaveAttribute("opacity");
    });

    it("hover and ref.start() don't animate", async () => {
      const { svg, first, ref } = renderWith({ trigger: "hover" });
      await userEvent.hover(svg);
      act(() => ref.current!.start());
      await settle();
      expect(first).not.toHaveAttribute("stroke-dasharray");
    });

    it("animates anyway with the ignoreReducedMotion prop", async () => {
      const { first } = renderWith({ trigger: "mount" }, { ignoreReducedMotion: true });
      await waitFor(() => expect(drawn(first)).toBeGreaterThan(0));
    });
  });

  describe("in-view", () => {
    // jsdom has no layout, so the viewport is simulated: `scrollIntoView`
    // reports every observed element as intersecting.
    let observers: { callback: IntersectionObserverCallback; targets: Element[] }[] = [];
    beforeEach(() => {
      observers = [];
      vi.stubGlobal(
        "IntersectionObserver",
        class {
          entry: { callback: IntersectionObserverCallback; targets: Element[] };
          constructor(callback: IntersectionObserverCallback) {
            this.entry = { callback, targets: [] };
            observers.push(this.entry);
          }
          observe(target: Element) {
            this.entry.targets.push(target);
          }
          unobserve(target: Element) {
            this.entry.targets = this.entry.targets.filter((t) => t !== target);
          }
          disconnect() {
            this.entry.targets = [];
          }
        },
      );
    });
    afterEach(() => vi.unstubAllGlobals());

    function scrollIntoView() {
      act(() => {
        for (const { callback, targets } of observers) {
          const entries = targets.map((target) => ({ target, isIntersecting: true }));
          if (entries.length) callback(entries as unknown as IntersectionObserverEntry[], {} as IntersectionObserver);
        }
      });
    }

    it("draws on once it scrolls into view, not before", async () => {
      const { first } = renderWith({ trigger: "in-view" });

      await settle();
      expect(first).not.toHaveAttribute("stroke-dasharray");

      scrollIntoView();
      await waitFor(() => expect(drawn(first)).toBeGreaterThan(0));
    });
  });
});
