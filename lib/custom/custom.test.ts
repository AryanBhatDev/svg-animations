import { describe, expect, it } from "vitest";
import { getIcon } from "@/lib/catalog";
import { customConfig, isHandMade } from "@/lib/custom";
import { HAND_MADE } from "@/lib/custom/hand-made";
import { type CubicBezier, generateComponent } from "@/lib/engine";
import { compileComponent } from "@/test/compile-component";
import { overflow, shapesByPart } from "@/test/outline";
import { typecheck } from "@/test/typecheck";

describe("Custom defaults", () => {
  it("gives bell a hand-made ring: the body swings from its crown and the clapper lags behind it", () => {
    const { custom, layers, trigger } = customConfig("bell");
    expect(isHandMade("bell")).toBe(true);
    expect(trigger).toBe("hover");
    expect(layers).toEqual([]);
    expect(custom).toMatchObject({ speed: 1, intensity: 1, loop: false });

    const { parts, steps } = custom!.choreography;
    expect(parts.body).toEqual({ shapes: [1], pivot: [12, 2] });
    expect(parts.clapper).toEqual({ shapes: [0], pivot: [12, 2] });
    const tracks = steps.flat();
    const body = tracks.find((t) => t.part === "body")!;
    const clapper = tracks.find((t) => t.part === "clapper")!;
    // Cause before effect: the clapper starts after the body, and swings
    // further (it hangs free inside it), so it strikes the rim.
    expect(clapper.delay ?? 0).toBeGreaterThan(body.delay ?? 0);
    const reach = (values: number[] = []) => Math.max(...values.map(Math.abs));
    expect(reach(clapper.keyframes?.rotate)).toBeGreaterThan(reach(body.keyframes?.rotate));
  });

  it.each(["align-horizontal-space-around", "rocket", "a-arrow-down"])(
    "falls back to the fixed draw-on for %s",
    (name) => {
      expect(isHandMade(name)).toBe(false);
      const { choreography } = customConfig(name).custom!;
      expect(choreography.steps).toEqual([
        [{ part: "icon", draw: true, stagger: 0.08, duration: 0.5, ease: [0.22, 1, 0.36, 1] satisfies CubicBezier }],
      ]);
      expect(choreography.parts).toEqual({ icon: {} });
    },
  );

  it.each(["ts", "js"] as const)("exports bell's Custom component as valid code (%s)", async (language) => {
    const icon = getIcon("bell")!;
    const source = await generateComponent({ name: "bell", nodes: icon.nodes, config: customConfig("bell"), language });
    expect(source).toContain("choreography:");
    expect(() => compileComponent(source, { language })).not.toThrow();
    if (language === "ts") expect(typecheck(source, "bell.tsx")).toEqual([]);
  });
});

/** The first hand-made batch, the owner's taste check (see docs/motion-brief.md). */
const BATCH = Object.keys(HAND_MADE);

describe("the first hand-made batch", () => {
  it("spans the motions the brief asks for, in about thirty icons", () => {
    // accessibility is Lucide's wheelchair.
    for (const name of ["bell", "clock", "alarm-clock", "basketball", "accessibility", "heart", "play", "pause"]) {
      expect(BATCH).toContain(name);
    }
    expect(BATCH.length).toBeGreaterThanOrEqual(28);
    expect(BATCH.length).toBeLessThanOrEqual(34);
  });

  describe.each(BATCH)("%s", (name) => {
    const icon = getIcon(name)!;
    const { choreography } = customConfig(name).custom!;
    const tracks = choreography.steps.flat();

    it("is a real icon whose parts name real shapes, each moved by one track at a time", () => {
      expect(icon).toBeDefined();
      expect(isHandMade(name)).toBe(true);
      for (const part of Object.values(choreography.parts)) {
        for (const shape of part.shapes ?? []) expect(shape).toBeLessThan(icon.nodes.length);
      }
      const byPart = shapesByPart(choreography, icon.nodes.length);
      for (const step of choreography.steps) {
        const parts = step.map((t) => t.part);
        expect(new Set(parts).size).toBe(parts.length);
        for (const part of parts) expect(byPart[part]?.length).toBeGreaterThan(0);
      }
    });

    it("ends every track at rest, the exact static frame", () => {
      for (const track of tracks) {
        const all = Object.entries(track.keyframes ?? {});
        for (const [key, values] of all) {
          // One keyframe per pose: every transform of a track moves in step.
          expect(values!.length).toBe(all[0][1]!.length);
          if (key === "turn") {
            expect(values![0]).toBe(0);
            expect(Number.isInteger(values!.at(-1))).toBe(true);
            expect(all).toHaveLength(1);
            continue;
          }
          const rest = key.startsWith("scale") ? 1 : 0;
          expect(values![0]).toBe(rest);
          expect(values!.at(-1)).toBe(rest);
        }
      }
    });

    it("is a short hover animation: about 400 to 900 ms", () => {
      const byPart = shapesByPart(choreography, icon.nodes.length);
      // A draw's shapes start one stagger apart, so its last one ends latest.
      const end = (t: (typeof tracks)[number]) =>
        (t.delay ?? 0) + t.duration + (t.draw ? (t.stagger ?? 0) * (byPart[t.part].length - 1) : 0);
      const length = choreography.steps.reduce((total, step) => total + Math.max(...step.map(end)), 0);
      expect(length).toBeGreaterThanOrEqual(0.4);
      expect(length).toBeLessThanOrEqual(0.9);
    });

    it("stays inside the 24×24 box at its highest intensity, and fits as designed", () => {
      expect(choreography.maxIntensity).toBeGreaterThanOrEqual(1);
      expect(choreography.maxIntensity).toBeLessThanOrEqual(2);
      expect(overflow(choreography, icon.nodes, choreography.maxIntensity)).toBeLessThanOrEqual(1e-9);
      // Nor does a squash ever pass through nothing and flip the shape over.
      for (const track of tracks) {
        for (const [key, values] of Object.entries(track.keyframes ?? {})) {
          if (!key.startsWith("scale")) continue;
          for (const value of values!) expect(1 + (value - 1) * choreography.maxIntensity).toBeGreaterThan(0);
        }
      }
    });
  });
});
