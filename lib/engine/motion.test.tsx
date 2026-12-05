// Engine seam: the kept motion features, each driven through a *generated*
// component (the shipped runtime) with a small test icon, sampled frame by
// frame: steps in order, pivots, partial turns, braking spins, draw-on, the
// no-snap restart, the loop rest beat and the seamless flag. Also: the
// runtime snapshot the generator pastes is up to date with runtime.tsx.
import { act, render } from "@testing-library/react";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { createRef, type ComponentType, type Ref } from "react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { type ArtNode, generateComponent, type IconConfig, type IconHandle, type IconMotion, type IconProps } from "@/lib/engine";
import { RUNTIME_BODY } from "@/lib/engine/runtime-source.generated";
import { cycleDuration } from "@/lib/icons/frames";
import { compileComponent } from "@/test/compile-component";

// jsdom has no geometry. The test icons are made of horizontal lines only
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

/** Two parts: `a`, one line (20 units); `b`, a path of two subpaths (8 and 12 units). */
const ART: ArtNode[] = [
  ["g", { "data-part": "a" }, [["path", { d: "M2 6h20" }]]],
  ["g", { "data-part": "b" }, [["path", { d: "M2 18h8M14 18h12" }]]],
];

const LINEAR: [number, number, number, number] = [0, 0, 1, 1];

const CONFIG: IconConfig = {
  trigger: "manual",
  loop: false,
  duration: 0.4,
  easing: "authored",
  delay: 0,
  repeatDelay: 0.6,
  intensity: 1,
  size: 24,
  strokeWidth: 1.5,
  absoluteStrokeWidth: false,
  color: "currentColor",
};

type Icon = ComponentType<IconProps & { ref?: Ref<IconHandle> }>;

async function renderIcon(motion: IconMotion, config: Partial<IconConfig> = {}) {
  // Duration defaults to the motion's own cycle, as an icon's does.
  const designed = cycleDuration({ motion, art: ART });
  const source = await generateComponent({
    name: "lines",
    art: ART,
    motion,
    config: { ...CONFIG, duration: designed, ...config },
  });
  const Lines = compileComponent(source).exports.LinesIcon as Icon;
  const ref = createRef<IconHandle>();
  const { container } = render(<Lines ref={ref} />);
  const svg = container.querySelector("svg")!;
  const part = (name: string) => svg.querySelector<SVGGElement>(`[data-part="${name}"]`)!;
  return {
    svg,
    part,
    angle: (name: string) => rotation(part(name)),
    play: () => act(() => ref.current!.play()),
    stop: () => act(() => ref.current!.stop()),
  };
}

/** The rotation Motion applied to an element, in degrees (0 when none). */
function rotation(el: Element): number {
  const match = ((el as SVGElement).style.transform ?? "").match(/rotate\((-?[\d.e+-]+)deg\)/);
  return match ? parseFloat(match[1]) : 0;
}

type Reading<T> = { t: number; v: T };

/** Reads every 8 ms for `ms`, times measured from `begin`. */
async function sample<T>(read: () => T, ms: number, begin = performance.now()): Promise<Reading<T>[]> {
  const readings: Reading<T>[] = [];
  const end = performance.now() + ms;
  while (performance.now() < end) {
    readings.push({ t: performance.now() - begin, v: read() });
    await act(() => new Promise((resolve) => setTimeout(resolve, 8)));
  }
  readings.push({ t: performance.now() - begin, v: read() });
  return readings;
}

/** An angle folded into half a period either way: 350° on is 10° back. */
const fold = (degrees: number, period = 360) => ((((degrees + period / 2) % period) + period) % period) - period / 2;

const hidden = (el: Element) => (el as SVGElement).style.visibility === "hidden";

/** Every dash pattern showing on the icon: its dash and gap, and the stroke's length. */
function dashes(svg: SVGSVGElement) {
  return [...svg.querySelectorAll("path")].flatMap((el) => {
    const pattern = el.getAttribute("stroke-dasharray");
    if (pattern === null || hidden(el)) return [];
    const [dash, gap] = pattern.split(/[\s,]+/).map(Number);
    return [{ dash, gap, length: geometry.getTotalLength.call(el) }];
  });
}

/**
 * How much ink each subpath shows, keyed by where it starts. Only
 * one-subpath stand-ins draw partly (a dash from the start); a path of
 * several is all or nothing.
 */
function ink(svg: SVGSVGElement): Record<string, number> {
  const drawn: Record<string, number> = {};
  for (const el of svg.querySelectorAll("path")) {
    const pattern = el.getAttribute("stroke-dasharray");
    const dash = hidden(el) ? 0 : pattern === null ? Infinity : Number(pattern.split(/[\s,]+/)[0]);
    for (const [, x, y, h] of (el.getAttribute("d") ?? "").matchAll(/M(-?[\d.]+)[ ,](-?[\d.]+)h(-?[\d.]+)/g)) {
      const key = `${x},${y}`;
      drawn[key] = Math.max(drawn[key] ?? 0, Math.min(Math.abs(+h), dash));
    }
  }
  return drawn;
}

const attributesOf = (el: Element) => Object.fromEntries([...el.attributes].map((a) => [a.name, a.value]));

/** `a` swings 10° out and back, then `b` swings 10° the other way (0.3 s each, linear). */
const TWO_STEPS: IconMotion = {
  parts: { a: { pivot: [12, 3] }, b: { pivot: [12, 3] } },
  steps: [
    [{ part: "a", keyframes: { rotate: [0, 10, 0] }, duration: 0.3, ease: LINEAR }],
    [{ part: "b", keyframes: { rotate: [0, -10, 0] }, duration: 0.3, ease: LINEAR }],
  ],
  seamless: true,
};

/** A 30° swing out and back, linear: 150°/s, so a frame moves it a few degrees at most. */
const SWING: IconMotion = {
  parts: { a: { pivot: [12, 12] } },
  steps: [[{ part: "a", keyframes: { rotate: [0, 30, 0] }, duration: 0.4, ease: LINEAR }]],
  seamless: true,
};

/** A six-toothed gear turning about the centre. */
const gear = (turn: number[], duration: number, ease = LINEAR): IconMotion => ({
  parts: { a: { pivot: [12, 12], symmetry: 6 } },
  steps: [[{ part: "a", keyframes: { turn }, duration, ease }]],
  intensity: { min: 0.5, max: 1.5 },
  seamless: true,
});

const DRAW: IconMotion = {
  parts: { a: {}, b: {} },
  steps: [
    [
      { part: "a", draw: true, duration: 0.25, ease: LINEAR },
      { part: "b", draw: true, duration: 0.25, ease: LINEAR },
    ],
  ],
  seamless: true,
};

describe("Engine: parts and steps", () => {
  it("turns each part about its pivot: a guide that paints nothing, centred on the pivot", async () => {
    const { part } = await renderIcon(TWO_STEPS);
    for (const name of ["a", "b"]) {
      const group = part(name);
      expect(group.style.transformBox).toBe("fill-box");
      expect(group.style.transformOrigin).toBe("center");
      const guide = group.querySelector("[data-pivot]")!;
      expect(guide).toHaveAttribute("fill", "none");
      expect(guide).toHaveAttribute("stroke", "none");
      const [x, y, w, h] = ["x", "y", "width", "height"].map((a) => Number(guide.getAttribute(a)));
      expect([x + w / 2, y + h / 2]).toEqual([12, 3]);
      // Larger than the icon from any pivot, so the art never moves the box's centre.
      expect(x).toBeLessThanOrEqual(-24);
      expect(x + w).toBeGreaterThanOrEqual(48);
      expect(y).toBeLessThanOrEqual(-24);
      expect(y + h).toBeGreaterThanOrEqual(48);
    }
  });

  it("plays its steps in order: a step starts once the one before it has finished", async () => {
    const { angle, play } = await renderIcon(TWO_STEPS);
    play();
    const readings = await sample(() => ({ a: angle("a"), b: angle("b") }), 900);

    const aMoving = readings.filter((r) => r.v.a !== 0);
    const bMoving = readings.filter((r) => r.v.b !== 0);
    expect(aMoving.length).toBeGreaterThan(5);
    expect(bMoving.length).toBeGreaterThan(5);
    expect(bMoving[0].t).toBeGreaterThanOrEqual(aMoving.at(-1)!.t);
    expect(Math.max(...aMoving.map((r) => r.v.a))).toBeGreaterThan(8);
    expect(Math.min(...bMoving.map((r) => r.v.b))).toBeLessThan(-8);
    expect(readings.at(-1)!.v).toEqual({ a: 0, b: 0 });
  });
});

describe("Engine: intensity", () => {
  it("scales how far a track strays from rest, except its fixed keys", async () => {
    const motion = (fixed?: "rotate"[]): IconMotion => ({
      ...SWING,
      steps: [[{ ...SWING.steps[0][0], fixed } as never]],
      intensity: { min: 0.5, max: 1.5 },
    });
    for (const [fixed, peak] of [[undefined, 45], [["rotate" as const], 30]] as const) {
      const { angle, play } = await renderIcon(motion(fixed as "rotate"[] | undefined), { intensity: 1.5 });
      play();
      const readings = await sample(() => angle("a"), 600);
      expect(Math.max(...readings.map((r) => r.v))).toBeGreaterThan(peak - 5);
      expect(Math.max(...readings.map((r) => r.v))).toBeLessThanOrEqual(peak + 0.01);
    }
  });
});

describe("Engine: turns", () => {
  it("turns a part 1/symmetry of a turn, at any intensity, then shows it at 0°: the same frame", async () => {
    const { angle, play } = await renderIcon(gear([0, 1 / 6], 0.3), { intensity: 0.5 });
    play();
    const readings = await sample(() => angle("a"), 500);

    const angles = readings.map((r) => r.v);
    expect(Math.max(...angles)).toBeGreaterThan(50);
    expect(Math.max(...angles)).toBeLessThanOrEqual(60 + 1e-6);
    // It only ever turns on, then lands at 0°.
    readings.forEach((r, i) => i > 0 && r.v !== 0 && expect(r.v).toBeGreaterThanOrEqual(readings[i - 1].v));
    expect(readings.at(-1)!.v).toBe(0);
  });

  it("spins a looping turn-only motion on at an even speed with no rest, and stop() brakes it to rest at 0°", async () => {
    // One turn in 0.4 s, eased in and out: spun on, that is 900°/s.
    const { angle, play, stop } = await renderIcon(gear([0, 1], 0.4, [0.65, 0, 0.35, 1]), { loop: true });

    const begin = performance.now();
    play();
    const readings = await sample(() => angle("a"), 1300, begin);

    // In every 100 ms it turns its even share, give or take a frame: never still, never slowing.
    let turned = 0;
    let from = readings.find((r) => r.t > 100)!;
    for (const r of readings) {
      if (r.t - from.t < 100) continue;
      const step = fold(r.v - from.v);
      expect(step).toBeGreaterThan((900 * (r.t - from.t) * 0.6) / 1000);
      turned += step;
      from = r;
    }
    expect(turned).toBeGreaterThan(720);

    stop();
    const braking = await sample(() => angle("a"), 800);
    // It slows to a stop: never back, never a jump (a 60° tooth on is the same pose).
    braking.forEach((r, i) => {
      if (i === 0) return;
      const step = fold(r.v - braking[i - 1].v, 60);
      expect(step).toBeGreaterThanOrEqual(-1e-6);
      expect(step).toBeLessThan(900 * ((r.t - braking[i - 1].t) / 1000) * 1.5 + 8);
    });
    const lastTurned = braking.findLastIndex((r) => r.v !== 0);
    expect(lastTurned).toBeLessThan(braking.length - 1);
    expect(Math.abs(fold(braking[lastTurned].v, 60))).toBeLessThan(6);
    expect(braking.at(-1)!.v).toBe(0);
  });
});

describe("Engine: draw-on", () => {
  it("draws one continuous dash, then settles to the static markup with no dash pattern left", async () => {
    const { svg, play } = await renderIcon(DRAW);

    for (let round = 0; round < 2; round += 1) {
      play();
      const readings = await sample(() => ({ dashes: dashes(svg), ink: ink(svg) }), 450);

      const all = readings.flatMap((r) => r.v.dashes);
      expect(all.length).toBeGreaterThan(5);
      for (const { dash, gap, length } of all) {
        // One dash, shorter than the stroke, and no second one: a pattern
        // that repeats along the stroke shows as beads.
        expect(dash).toBeLessThan(length);
        expect(gap).toBeGreaterThan(length);
      }
      // Ink only grows a little at a time, up to the whole icon.
      readings.forEach((r, i) => {
        if (i === 0) return;
        for (const key of Object.keys(r.v.ink)) {
          expect(r.v.ink[key]).toBeGreaterThanOrEqual((readings[i - 1].v.ink[key] ?? 0) - 1e-6);
          expect(r.v.ink[key] - (readings[i - 1].v.ink[key] ?? 0)).toBeLessThan(8);
        }
      });
      expect(readings.at(-1)!.v.ink).toEqual({ "2,6": 20, "2,18": 8, "14,18": 12 });
    }
    const paths = svg.querySelectorAll("path");
    expect(paths).toHaveLength(2);
    expect(attributesOf(paths[0])).toEqual({ d: "M2 6h20" });
    expect(attributesOf(paths[1])).toEqual({ d: "M2 18h8M14 18h12" });
  });

  it("with a retract, starts on the full stroke, takes it back from its tip, then draws it again", async () => {
    const { svg, play } = await renderIcon({
      parts: { a: {} },
      steps: [[{ part: "a", draw: true, retract: { duration: 0.15, ease: LINEAR }, duration: 0.25, ease: LINEAR }]],
      seamless: true,
    });
    for (let round = 0; round < 2; round += 1) {
      play();
      const readings = (await sample(() => ink(svg)["2,6"], 500)).map((r) => r.v);
      // Never a jump: the first frame is the full stroke, and it changes a little at a time.
      expect(readings[0]).toBeGreaterThan(17);
      readings.forEach((v, i) => i && expect(Math.abs(v - readings[i - 1])).toBeLessThan(8));
      const low = readings.indexOf(Math.min(...readings));
      expect(readings[low]).toBeLessThan(3);
      expect(low).toBeGreaterThan(0);
      expect(readings.at(-1)).toBe(20);
    }
    expect(attributesOf(svg.querySelector("path")!)).toEqual({ d: "M2 6h20" });
  });

  it("with an onward retract, clears the stroke from its start towards its tip, then draws it again from its start", async () => {
    const { svg, play } = await renderIcon({
      parts: { a: {} },
      steps: [[{ part: "a", draw: true, retract: { duration: 0.15, ease: LINEAR, onward: true }, duration: 0.25, ease: LINEAR }]],
      seamless: true,
    });
    play();
    const pen = () => [...svg.querySelectorAll("path")].find((el) => el.hasAttribute("stroke-dasharray"));
    const readings = (
      await sample(() => {
        const el = pen();
        return el && !hidden(el)
          ? { dash: Number(el.getAttribute("stroke-dasharray")!.split(/[\s,]+/)[0]), offset: el.getAttribute("stroke-dashoffset") }
          : undefined;
      }, 500)
    ).map((r) => r.v);
    const low = readings.findIndex((r) => r && r.dash < 3);
    expect(low).toBeGreaterThan(0);
    // While clearing, what is left runs to the tip (offset by the cleared share); drawing again, it runs from the start.
    const clearing = readings.slice(0, low).filter((r) => r && r.dash > 3 && r.dash < 17);
    expect(clearing.length).toBeGreaterThan(0);
    for (const r of clearing) expect(Number(r!.offset)).toBeCloseTo(r!.dash - 20);
    const drawing = readings.slice(low).filter((r) => r && r.dash > 3 && r.dash < 17);
    expect(drawing.length).toBeGreaterThan(0);
    for (const r of drawing) expect(r!.offset).toBeNull();
    expect(attributesOf(svg.querySelector("path")!)).toEqual({ d: "M2 6h20" });
  });

  it("draws a path's subpaths in order: the second only once the first is drawn through", async () => {
    const { svg, play } = await renderIcon(DRAW);
    play();
    const readings = await sample(() => ink(svg), 450);

    expect(readings.some((r) => r.v["2,18"] > 0 && r.v["2,18"] < 8)).toBe(true);
    expect(readings.some((r) => r.v["14,18"] > 0 && r.v["14,18"] < 12)).toBe(true);
    for (const r of readings) if (r.v["14,18"] > 0) expect(r.v["2,18"]).toBe(8);
  });
});

describe("Engine: restarts and loops", () => {
  it("plays on through a re-play mid-play, never snapping back to rest, and rests once", async () => {
    const { angle, play } = await renderIcon(SWING);

    const begin = performance.now();
    play();
    const readings = await sample(() => angle("a"), 150, begin);
    play();
    readings.push(...(await sample(() => angle("a"), 500, begin)));

    readings.forEach((r, i) => {
      if (i === 0) return;
      const elapsed = (r.t - readings[i - 1].t) / 1000;
      expect(Math.abs(r.v - readings[i - 1].v)).toBeLessThan(150 * elapsed * 1.5 + 4);
    });
    expect(Math.max(...readings.map((r) => r.v))).toBeGreaterThan(25);
    const atRest = readings.findIndex((r, i) => i > 3 && r.v === 0);
    expect(readings[atRest].t).toBeLessThan(550);
    expect(readings.slice(atRest).every((r) => r.v === 0)).toBe(true);
  });

  it("rests on the static frame between a loop's cycles (the rest beat)", async () => {
    const { angle, play, stop } = await renderIcon(SWING, { loop: true });
    play();
    const readings = await sample(() => angle("a"), 1600);
    stop();

    const firstStop = readings.findIndex((r, i) => i > 0 && readings[i - 1].v !== 0 && r.v === 0);
    expect(firstStop).toBeGreaterThan(0);
    const again = readings.findIndex((r, i) => i > firstStop && r.v !== 0 && readings[i - 1].v === 0);
    expect(again).toBeGreaterThan(firstStop);
    // The repeat delay: 0.6 s by default, held on the static frame.
    expect(readings[again].t - readings[firstStop].t).toBeGreaterThan(450);
    expect(readings.slice(firstStop, again).every((r) => r.v === 0)).toBe(true);
  });

  it("ignores Loop for a motion that is not seamless: one cycle, then rest", async () => {
    const { angle, play } = await renderIcon({ ...SWING, seamless: false }, { loop: true });
    play();
    const readings = await sample(() => angle("a"), 1600);

    const moving = readings.filter((r) => r.v !== 0);
    expect(moving.length).toBeGreaterThan(5);
    expect(moving.at(-1)!.t).toBeLessThan(600);
  });
});

describe("Engine: Infinite loop", () => {
  /** Times (ms) the swing sat on its static frame between two moving readings. */
  const restsBetween = (readings: Reading<number>[]) => {
    const rests: number[] = [];
    let from: number | undefined;
    readings.forEach((r, i) => {
      if (i === 0) return;
      if (r.v === 0 && readings[i - 1].v !== 0) from = r.t;
      if (r.v !== 0 && readings[i - 1].v === 0 && from !== undefined) rests.push(r.t - from);
    });
    return rests;
  };

  it("with no repeat delay, plays cycle after cycle with no rest, until stop()", async () => {
    const { angle, play, stop } = await renderIcon(SWING, { loop: "infinite", repeatDelay: 0 });
    play();
    const readings = await sample(() => angle("a"), 1300);
    stop();
    // Three cycles of 0.4 s fit in 1.3 s only with no 0.6 s rest between them.
    expect(readings.filter((r, i) => i > 0 && r.v > 25 && readings[i - 1].v <= 25).length).toBeGreaterThanOrEqual(3);
    for (const rest of restsBetween(readings)) expect(rest).toBeLessThan(100);
    const after = await sample(() => angle("a"), 900);
    expect(after.at(-1)!.v).toBe(0);
    expect(after.filter((r) => r.t > 500).every((r) => r.v === 0)).toBe(true);
  });

  it("keeps ringing after the hover ends; stop() ends it", async () => {
    const { svg, angle, stop } = await renderIcon(SWING, { loop: "infinite", repeatDelay: 0, trigger: "hover" });
    await userEvent.hover(svg);
    await userEvent.unhover(svg);
    const readings = await sample(() => angle("a"), 1000);
    expect(readings.filter((r) => r.t > 600).some((r) => r.v !== 0)).toBe(true);
    stop();
    const after = await sample(() => angle("a"), 900);
    expect(after.filter((r) => r.t > 500).every((r) => r.v === 0)).toBe(true);
  });

  it("a second click stops it (click trigger)", async () => {
    const { svg, angle } = await renderIcon(SWING, { loop: "infinite", repeatDelay: 0, trigger: "click" });
    await userEvent.click(svg);
    expect((await sample(() => angle("a"), 900)).filter((r) => r.t > 500).some((r) => r.v !== 0)).toBe(true);
    await userEvent.click(svg);
    const after = await sample(() => angle("a"), 900);
    expect(after.filter((r) => r.t > 500).every((r) => r.v === 0)).toBe(true);
  });

  it("rests while the tab is hidden and picks up again when it is shown", async () => {
    const { angle, play, stop } = await renderIcon(SWING, { loop: "infinite" });
    let hiddenTab = false;
    const spy = vi.spyOn(document, "hidden", "get").mockImplementation(() => hiddenTab);
    try {
      play();
      await sample(() => angle("a"), 150);
      hiddenTab = true;
      act(() => {
        document.dispatchEvent(new Event("visibilitychange"));
      });
      const whileHidden = await sample(() => angle("a"), 600);
      expect(whileHidden.filter((r) => r.t > 50).every((r) => r.v === 0)).toBe(true);
      hiddenTab = false;
      act(() => {
        document.dispatchEvent(new Event("visibilitychange"));
      });
      expect((await sample(() => angle("a"), 300)).some((r) => r.v !== 0)).toBe(true);
      stop();
    } finally {
      spy.mockRestore();
    }
  });

  describe("offscreen", () => {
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

    const scroll = (isIntersecting: boolean) =>
      act(() => {
        for (const { callback, targets } of observers) {
          const entries = targets.map((target) => ({ target, isIntersecting }));
          if (entries.length) callback(entries as unknown as IntersectionObserverEntry[], {} as IntersectionObserver);
        }
      });

    it("rests while offscreen and picks up again once back in view", async () => {
      const { angle, play, stop } = await renderIcon(SWING, { loop: "infinite" });
      play();
      await sample(() => angle("a"), 150);
      scroll(false);
      expect((await sample(() => angle("a"), 600)).filter((r) => r.t > 50).every((r) => r.v === 0)).toBe(true);
      scroll(true);
      expect((await sample(() => angle("a"), 300)).some((r) => r.v !== 0)).toBe(true);
      stop();
    });
  });

  it("is ignored for a motion that is not seamless: one cycle, then rest", async () => {
    const { angle, play } = await renderIcon({ ...SWING, seamless: false }, { loop: "infinite" });
    play();
    const readings = await sample(() => angle("a"), 1200);
    expect(readings.filter((r) => r.v !== 0).at(-1)!.t).toBeLessThan(600);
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

    it("rests on its static frame", async () => {
      const { angle, play } = await renderIcon(SWING, { loop: "infinite", trigger: "mount" });
      play();
      expect((await sample(() => angle("a"), 500)).every((r) => r.v === 0)).toBe(true);
    });
  });
});

describe("Engine: tuning", () => {
  /** When a reading first leaves rest, and when it last moved (ms). */
  const span = (readings: Reading<number>[]) => {
    const moving = readings.filter((r) => r.v !== 0);
    return { first: moving[0]?.t ?? Infinity, last: moving.at(-1)?.t ?? -Infinity, count: moving.length };
  };

  it("duration sets the length of a cycle, keeping its shape", async () => {
    const run = async (duration?: number) => {
      const { angle, play } = await renderIcon(SWING, duration === undefined ? {} : { duration });
      play();
      return span(await sample(() => angle("a"), 1100));
    };
    const designed = await run();
    const slow = await run(0.8);
    expect(designed.last).toBeLessThan(500);
    expect(slow.last).toBeGreaterThan(650);
    expect(slow.last).toBeLessThan(950);
  });

  it("delay holds the static frame before the first cycle", async () => {
    const { angle, play } = await renderIcon(SWING, { delay: 0.3 });
    play();
    const { first, last } = span(await sample(() => angle("a"), 900));
    expect(first).toBeGreaterThan(260);
    expect(last).toBeLessThan(800);
  });

  it("repeat delay is the rest between a loop's cycles, Infinite's too", async () => {
    const { angle, play, stop } = await renderIcon(SWING, { loop: "infinite", repeatDelay: 0.3 });
    play();
    const readings = await sample(() => angle("a"), 1250);
    stop();
    const firstStop = readings.findIndex((r, i) => i > 0 && readings[i - 1].v !== 0 && r.v === 0);
    const again = readings.findIndex((r, i) => i > firstStop && r.v !== 0 && readings[i - 1].v === 0);
    expect(firstStop).toBeGreaterThan(0);
    expect(again).toBeGreaterThan(firstStop);
    const rest = readings[again].t - readings[firstStop].t;
    expect(rest).toBeGreaterThan(220);
    expect(rest).toBeLessThan(450);
  });

  it("a counted loop plays its cycles in all, even once the hover ends, then rests", async () => {
    const { svg, angle } = await renderIcon(SWING, { loop: 3, repeatDelay: 0.1, trigger: "hover" });
    await userEvent.hover(svg);
    await userEvent.unhover(svg);
    const readings = await sample(() => angle("a"), 2000);
    // Three swings past 25° (a cycle is 0.4 s, with 0.1 s between).
    const peaks = readings.filter((r, i) => i > 0 && r.v > 25 && readings[i - 1].v <= 25).length;
    expect(peaks).toBe(3);
    expect(span(readings).last).toBeLessThan(1600);
    expect(readings.at(-1)!.v).toBe(0);
  });

  it("a custom curve eases every leg alike, and keeps the keyframes", async () => {
    // A curve that holds back: at a quarter of each leg it has barely moved.
    const { angle, play } = await renderIcon(SWING, { easing: [0.9, 0, 1, 0.1] });
    play();
    const readings = await sample(() => angle("a"), 600);
    const quarter = readings.filter((r) => r.t > 30 && r.t < 70);
    for (const r of quarter) expect(Math.abs(r.v)).toBeLessThan(4);
    // It still reaches the keyframe (30°) and comes back to rest.
    expect(Math.max(...readings.map((r) => r.v))).toBeGreaterThan(27);
    expect(readings.at(-1)!.v).toBe(0);
  });

  it("a spring with no room to overshoot never passes its keyframe", async () => {
    // The test icon has no measured overshoot: its bounce is held at 0.
    const { angle, play } = await renderIcon(SWING, { easing: { type: "spring", bounce: 1 } });
    play();
    const readings = await sample(() => angle("a"), 600);
    expect(Math.max(...readings.map((r) => r.v))).toBeLessThanOrEqual(30 + 1e-6);
    expect(Math.max(...readings.map((r) => r.v))).toBeGreaterThan(25);
    expect(readings.at(-1)!.v).toBe(0);
  });

  it("a spring overshoots each keyframe as far as the icon allows, and no further", async () => {
    const { angle, play } = await renderIcon({ ...SWING, overshoot: 0.2 }, { easing: { type: "spring", bounce: 1 } });
    play();
    const readings = await sample(() => angle("a"), 700);
    const top = Math.max(...readings.map((r) => r.v));
    // Past 30° (the keyframe), within 20% of the leg past it.
    expect(top).toBeGreaterThan(31);
    expect(top).toBeLessThanOrEqual(36 + 1e-6);
    expect(readings.at(-1)!.v).toBe(0);
  });

  it("a physical spring plays too, held to the same overshoot", async () => {
    const physics = { type: "physics" as const, stiffness: 1000, damping: 1, mass: 1 };
    const { angle, play } = await renderIcon({ ...SWING, overshoot: 0.2 }, { easing: physics });
    play();
    const readings = await sample(() => angle("a"), 700);
    expect(Math.max(...readings.map((r) => r.v))).toBeLessThanOrEqual(36 + 1e-6);
    expect(readings.at(-1)!.v).toBe(0);
  });

  it("absoluteStrokeWidth keeps the stroke its width in pixels at any size", async () => {
    const source = await generateComponent({ name: "lines", art: ART, motion: SWING, config: { ...CONFIG, size: 48 } });
    const Lines = compileComponent(source).exports.LinesIcon as Icon;
    const { container, rerender } = render(<Lines strokeWidth={2} absoluteStrokeWidth />);
    expect(container.querySelector("svg")).toHaveAttribute("stroke-width", "1");
    rerender(<Lines strokeWidth={2} />);
    expect(container.querySelector("svg")).toHaveAttribute("stroke-width", "2");
  });
});

describe("Engine: runtime snapshot", () => {
  it("runtime-source.generated.ts is up to date with runtime.tsx (run `npm run engine:runtime`)", () => {
    const source = readFileSync(join(__dirname, "runtime.tsx"), "utf8");
    const region = source.match(/\/\/ #region runtime\n([\s\S]*?)\/\/ #endregion/);
    expect(region).not.toBeNull();
    expect(RUNTIME_BODY).toBe(region![1].trim() + "\n");
  });
});
