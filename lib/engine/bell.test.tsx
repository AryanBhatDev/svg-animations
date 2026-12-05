// The primary seam: an icon's source → its generated component. bell's three
// files go through the generator, the output is compiled with only `react`
// and `motion/react` resolvable, then rendered and played in jsdom.
import { act, render } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import * as prettier from "prettier";
import { type ComponentType, createRef, type Ref } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getIcon } from "@/lib/catalog";
import { AnimatedIcon, generateComponent, type IconConfig, type IconHandle, type IconProps } from "@/lib/engine";
import { compileComponent } from "@/test/compile-component";
import { overflow } from "@/lib/icons/outline";
import { typecheck } from "@/test/typecheck";

const bell = getIcon("bell")!;
const BASE: IconConfig = { ...bell.defaults, trigger: "manual" };

type Bell = ComponentType<IconProps & { ref?: Ref<IconHandle> }>;

async function compileBell(config: IconConfig = BASE, language: "ts" | "js" = "ts") {
  const source = await generateComponent({ name: "bell", art: bell.art, motion: bell.motion, config, language });
  const { exports, imports } = compileComponent(source, { language });
  return { source, imports, BellIcon: exports.BellIcon as Bell, exports };
}

async function renderBell(config: Partial<IconConfig> = {}, props: IconProps = {}) {
  const { BellIcon } = await compileBell({ ...BASE, ...config });
  const ref = createRef<IconHandle>();
  const { container } = render(<BellIcon ref={ref} {...props} />);
  const svg = container.querySelector("svg")!;
  const part = (name: string) => svg.querySelector<SVGGElement>(`[data-part="${name}"]`)!;
  return {
    svg,
    part,
    ref,
    body: () => rotation(part("body")),
    play: () => act(() => ref.current!.play()),
  };
}

/** The rotation Motion applied to an element, in degrees (0 when none). */
function rotation(el: Element): number {
  const match = ((el as SVGElement).style.transform ?? "").match(/rotate\((-?[\d.e-]+)deg\)/);
  return match ? parseFloat(match[1]) : 0;
}

/** Reads `read()` every 8 ms for `ms`, with the time of each reading. */
async function sample<T>(read: () => T, ms: number): Promise<{ t: number; v: T }[]> {
  const readings: { t: number; v: T }[] = [];
  const begin = performance.now();
  while (performance.now() < begin + ms) {
    readings.push({ t: performance.now() - begin, v: read() });
    await new Promise((resolve) => setTimeout(resolve, 8));
  }
  readings.push({ t: performance.now() - begin, v: read() });
  return readings;
}

const wait = (ms: number) => act(() => new Promise((resolve) => setTimeout(resolve, ms)));
const peak = (values: number[]) => Math.max(...values.map(Math.abs));
/** The shapes as markup, without the parts' groups and pivot guides. */
const shapesOf = (svg: Element) =>
  [...svg.querySelectorAll("path, circle, ellipse, line, polygon, polyline, rect:not([data-pivot])")].map((s) =>
    s.getAttribute("d"),
  );
const artShapes = bell.art.flatMap(([, , children]) => (children ?? []).map(([, attrs]) => attrs.d));

// Type-checking a whole generated file takes 2–3 s on an idle machine; leave room under load.
describe("bell: generated file", { timeout: 20_000 }, () => {
  it("compiles with only react and motion/react, and type-checks strictly", async () => {
    const { source, imports, BellIcon } = await compileBell();
    expect(typeof BellIcon).toBe("object");
    expect(new Set(imports)).toEqual(new Set(["react", "react/jsx-runtime", "motion/react"]));
    expect(typecheck(source, "BellIcon.tsx")).toEqual([]);
  });

  it("compiles as plain JavaScript with no type syntax left, and type-checks as JS", async () => {
    const { source, imports, BellIcon } = await compileBell(BASE, "js");
    expect(typeof BellIcon).toBe("object");
    expect(new Set(imports)).toEqual(new Set(["react", "react/jsx-runtime", "motion/react"]));
    expect(source).not.toMatch(/: IconConfig|<IconHandle|(?<![.\w])type /);
    expect(typecheck(source, "BellIcon.jsx")).toEqual([]);
  });

  it("is BellIcon, with a Quiver header and no third-party licence notice, formatted with Prettier", async () => {
    const { source, exports } = await compileBell();
    expect(exports.default).toBe(exports.BellIcon);
    expect(exports.BellIconConfig).toEqual(BASE);
    expect(source).toMatch(/^\/\*\*\n \* BellIcon: an animated icon from Quiver/);
    expect(source).not.toMatch(/licen[cs]e|copyright|ISC/i);
    expect(await prettier.format(source, { parser: "babel-ts" })).toBe(source);
  });

  it("credits no other icon set, in TypeScript or JavaScript", async () => {
    for (const language of ["ts", "js"] as const) {
      const { source } = await compileBell(BASE, language);
      expect(source).not.toMatch(/lucide/i);
    }
  });

  it("writes its tuned config, and props override it", async () => {
    const { source } = await compileBell({ ...BASE, duration: 0.6, color: "#ff0000" });
    expect(source).toContain("duration: 0.6");
    const { svg } = await renderBell({ size: 24, color: "#ff0000" }, { size: 40, strokeWidth: 2, className: "x", "aria-label": "Bell" });
    expect(svg).toHaveAttribute("width", "40");
    expect(svg).toHaveAttribute("stroke-width", "2");
    expect(svg).toHaveAttribute("stroke", "#ff0000");
    expect(svg).toHaveAttribute("class", "x");
    expect(svg).toHaveAttribute("aria-label", "Bell");
  });

  it("stays inside the 24×24 box at its highest intensity", () => {
    expect(overflow(bell.motion, bell.art, bell.motion.intensity!.max)).toBeLessThanOrEqual(0);
  });

  it("renders the same markup as the live preview", async () => {
    const { BellIcon } = await compileBell();
    const exported = render(<BellIcon />).container.innerHTML;
    const preview = render(<AnimatedIcon art={bell.art} motion={bell.motion} config={BASE} />).container.innerHTML;
    expect(preview).toBe(exported);
  });
});

describe("bell: playback", () => {
  it("rests on its static art: the art's shapes, in its parts, unmoved", async () => {
    const { svg, part } = await renderBell();
    expect(shapesOf(svg)).toEqual(artShapes);
    expect(part("body").querySelectorAll("path")).toHaveLength(2);
    expect(part("clapper").querySelectorAll("path")).toHaveLength(1);
    expect(rotation(part("body"))).toBe(0);
    expect(rotation(part("clapper"))).toBe(0);
  });

  it("rings when played and comes to rest on the static frame", async () => {
    const { svg, part, body, play } = await renderBell();
    play();
    const readings = await sample(body, 1100);
    expect(peak(readings.map((r) => r.v))).toBeGreaterThan(8);
    expect(rotation(part("body"))).toBe(0);
    expect(rotation(part("clapper"))).toBe(0);
    expect(shapesOf(svg)).toEqual(artShapes);
  });

  it("duration sets its timing", async () => {
    const lastMove = async (duration: number) => {
      const { body, play } = await renderBell({ duration });
      play();
      const readings = await sample(body, 1100);
      return readings.filter((r) => r.v !== 0).at(-1)!.t;
    };
    const normal = await lastMove(0.86);
    const fast = await lastMove(0.43);
    expect(normal).toBeGreaterThan(650);
    expect(fast).toBeLessThan(normal * 0.65);
  });

  it("intensity scales its amplitude, clamped to bell's range", async () => {
    const peakAt = async (intensity: number) => {
      const { body, play } = await renderBell({ intensity });
      play();
      return peak((await sample(body, 900)).map((r) => r.v));
    };
    const half = await peakAt(0.5);
    const max = await peakAt(1.5);
    const over = await peakAt(4);
    expect(half).toBeLessThanOrEqual(5 + 1e-9);
    expect(half).toBeGreaterThan(4);
    expect(max).toBeGreaterThan(13);
    expect(over).toBeLessThanOrEqual(15 + 1e-9);
  });

  it("loops: rings again after a rest on the static frame, and stop() lets the ring finish", async () => {
    const { ref, body, play } = await renderBell({ loop: true });
    play();
    const readings = await sample(body, 2300);
    const moving = readings.filter((r) => r.v !== 0);
    // A second ring starts after the first ends and the rest beat holds still.
    const gap = moving.findIndex((r, i) => i > 0 && r.t - moving[i - 1].t > 300);
    expect(gap).toBeGreaterThan(0);
    act(() => ref.current!.stop());
    const after = await sample(body, 1600);
    expect(after.at(-1)!.v).toBe(0);
    // Once at rest it stays: no ring starts after stop().
    const restAt = after.findIndex((r) => r.v === 0 && after.slice(after.indexOf(r)).every((s) => s.v === 0));
    expect(restAt).toBeGreaterThanOrEqual(0);
    expect(after[restAt].t).toBeLessThan(1000);
  });

  it("reset() puts it back on the static frame at once", async () => {
    const { part, body, play, ref } = await renderBell({ loop: true });
    play();
    await wait(200);
    expect(body()).not.toBe(0);
    act(() => ref.current!.reset());
    // Within a frame.
    await wait(40);
    expect(rotation(part("body"))).toBe(0);
    expect(rotation(part("clapper"))).toBe(0);
    await wait(900);
    expect(body()).toBe(0);
  });

  it("manual: does nothing on its own", async () => {
    const { body } = await renderBell({ trigger: "manual" });
    expect(peak((await sample(body, 300)).map((r) => r.v))).toBe(0);
  });

  it("hover: rings when hovered", async () => {
    const { svg, body } = await renderBell({ trigger: "hover" });
    await userEvent.hover(svg);
    expect(peak((await sample(body, 500)).map((r) => r.v))).toBeGreaterThan(5);
  });

  it("click: rings when clicked, not when hovered", async () => {
    const { svg, body } = await renderBell({ trigger: "click" });
    await userEvent.hover(svg);
    expect(peak((await sample(body, 300)).map((r) => r.v))).toBe(0);
    await userEvent.click(svg);
    expect(peak((await sample(body, 500)).map((r) => r.v))).toBeGreaterThan(5);
  });

  it("mount: rings as soon as it mounts", async () => {
    const { body } = await renderBell({ trigger: "mount" });
    expect(peak((await sample(body, 500)).map((r) => r.v))).toBeGreaterThan(5);
  });

  describe("in-view", () => {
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

    it("rings once it scrolls into view, not before", async () => {
      const { body } = await renderBell({ trigger: "in-view" });
      expect(peak((await sample(body, 200)).map((r) => r.v))).toBe(0);
      act(() => {
        for (const { callback, targets } of observers) {
          const entries = targets.map((target) => ({ target, isIntersecting: true }));
          if (entries.length) callback(entries as unknown as IntersectionObserverEntry[], {} as IntersectionObserver);
        }
      });
      expect(peak((await sample(body, 500)).map((r) => r.v))).toBeGreaterThan(5);
    });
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

    it("rests on its static frame: mount, hover and play() do nothing", async () => {
      const { svg, body, play } = await renderBell({ trigger: "mount", loop: true });
      await userEvent.hover(svg);
      play();
      expect(peak((await sample(body, 500)).map((r) => r.v))).toBe(0);
      expect(shapesOf(svg)).toEqual(artShapes);
    });

    it("animates anyway with ignoreReducedMotion (the live editor's opt-out)", async () => {
      const { body } = await renderBell({ trigger: "mount" }, { ignoreReducedMotion: true });
      expect(peak((await sample(body, 500)).map((r) => r.v))).toBeGreaterThan(5);
    });
  });
});
