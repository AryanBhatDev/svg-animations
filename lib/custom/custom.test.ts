import { describe, expect, it } from "vitest";
import { getIcon } from "@/lib/catalog";
import { customConfig, isHandMade } from "@/lib/custom";
import { type CubicBezier, generateComponent } from "@/lib/engine";
import { compileComponent } from "@/test/compile-component";
import { typecheck } from "@/test/typecheck";

type Point = [number, number];

/** Points on a circle (or the part of it between two angles, in degrees). */
function arc([cx, cy]: Point, r: number, from = 0, to = 360): Point[] {
  return Array.from({ length: 37 }, (_, i) => {
    const a = ((from + ((to - from) * i) / 36) * Math.PI) / 180;
    return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
  });
}

/**
 * Bell's outline from Lucide's path data, as points a stroke passes through
 * or bounds: the body's rim corners (radius-1 arcs about (4, 16) and (20, 16)),
 * its flat lip at y = 17, its dome (radius 6 about (12, 8)) and the side
 * curves' control points; the clapper's arc (radius 2 about (12, 20)).
 */
const BELL_OUTLINE: Record<string, Point[]> = {
  body: [
    ...arc([4, 16], 1),
    ...arc([20, 16], 1),
    ...arc([12, 8], 6, 180, 360),
    [3.262, 15.326],
    [4.589, 13.956],
    [6, 12.499],
    [20.74, 15.327],
    [19.41, 13.956],
    [18, 12.499],
  ],
  clapper: arc([12, 20], 2, 0, 180),
};

const rotate = ([x, y]: Point, [px, py]: Point, degrees: number): Point => {
  const a = (degrees * Math.PI) / 180;
  const [dx, dy] = [x - px, y - py];
  return [px + dx * Math.cos(a) - dy * Math.sin(a), py + dx * Math.sin(a) + dy * Math.cos(a)];
};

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
    // A hover animation is short.
    const longest = Math.max(...tracks.map((t) => (t.delay ?? 0) + t.duration));
    expect(longest).toBeGreaterThanOrEqual(0.4);
    expect(longest).toBeLessThanOrEqual(0.9);
  });

  it("keeps every part of the ringing bell inside the 24×24 box at the highest intensity", () => {
    const { choreography } = customConfig("bell").custom!;
    const half = 1; // half of the default 2-unit stroke
    for (const track of choreography.steps.flat()) {
      const { pivot } = choreography.parts[track.part];
      for (const angle of track.keyframes?.rotate ?? []) {
        for (const point of BELL_OUTLINE[track.part]) {
          const [x, y] = rotate(point, pivot!, angle * choreography.maxIntensity);
          expect(x - half).toBeGreaterThanOrEqual(0);
          expect(x + half).toBeLessThanOrEqual(24);
          expect(y - half).toBeGreaterThanOrEqual(0);
          expect(y + half).toBeLessThanOrEqual(24);
        }
      }
    }
  });

  it("ends every track at rest, the exact static frame", () => {
    for (const track of customConfig("bell").custom!.choreography.steps.flat()) {
      for (const [key, values] of Object.entries(track.keyframes ?? {})) {
        const rest = key.startsWith("scale") ? 1 : 0;
        expect(values![0]).toBe(rest);
        expect(values!.at(-1)).toBe(rest);
      }
    }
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
