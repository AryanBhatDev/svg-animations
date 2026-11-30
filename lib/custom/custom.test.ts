import { describe, expect, it } from "vitest";
import { getAllIcons, getIcon } from "@/lib/catalog";
import { type Choreography, RANGES } from "@/lib/config";
import { CUSTOM_TUNING, customConfig, fallbackFor, isHandMade, WHOLE_ICON } from "@/lib/custom";
import { EASE, HAND_MADE } from "@/lib/custom/hand-made";
import { ENGINE_DEFAULTS } from "@/lib/engine/runtime";
import { type CubicBezier, generateComponent } from "@/lib/engine";
import { compileComponent } from "@/test/compile-component";
import { overflow, shapePoints, shapesByPart } from "@/test/outline";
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

  it.each([
    ["align-horizontal-space-around", "press"],
    ["letter-a", "press"],
    ["anchor", "tilt"],
    ["cake", "tilt"],
  ] as const)("falls back to the whole-icon %s for %s, drawing nothing", (name, kind) => {
    expect(isHandMade(name)).toBe(false);
    expect(fallbackFor(name)).toBe(kind);
    const { choreography } = customConfig(name, getIcon(name)!.nodes).custom!;
    expect(choreography).toBe(WHOLE_ICON[kind]);
  });

  it("gives a family icon its family's motion once it has the icon's shapes", () => {
    const { nodes } = getIcon("arrow-right-to-line")!;
    const { choreography } = customConfig("arrow-right-to-line", nodes).custom!;
    expect(choreography.parts.actor.shapes).toEqual([0, 1]);
    // Without its shapes, a family icon can only take its fallback.
    expect(customConfig("arrow-right-to-line").custom!.choreography).toBe(WHOLE_ICON.tilt);
  });

  it.each(["ts", "js"] as const)("exports bell's Custom component as valid code (%s)", async (language) => {
    const icon = getIcon("bell")!;
    const source = await generateComponent({ name: "bell", nodes: icon.nodes, config: customConfig("bell"), language });
    expect(source).toContain("choreography:");
    expect(() => compileComponent(source, { language })).not.toThrow();
    if (language === "ts") expect(typecheck(source, "bell.tsx")).toEqual([]);
  });

  it("rejects a track that both turns and rotates a part (one would be lost)", async () => {
    const icon = getIcon("bell")!;
    const source = await generateComponent({ name: "bell", nodes: icon.nodes, config: customConfig("bell") });
    const track = (keyframes: string) =>
      `import type { Choreography } from "./bell";\n` +
      `export const c: Choreography = { parts: { a: {} }, maxIntensity: 1, steps: [[{ part: "a", duration: 1, keyframes: ${keyframes} }]] };\n`;

    expect(typecheck(track("{ turn: [0, 1] }"), "turn.ts", { "bell.tsx": source })).toEqual([]);
    expect(typecheck(track("{ rotate: [0, 10, 0], x: [0, 1, 0] }"), "rotate.ts", { "bell.tsx": source })).toEqual([]);
    expect(typecheck(track("{ turn: [0, 1], rotate: [0, 10, 0] }"), "both.ts", { "bell.tsx": source })).not.toEqual([]);
  });

  it("restates exactly the Engine runtime's own defaults (the runtime ships self-contained)", () => {
    expect(ENGINE_DEFAULTS.DRAW_EASE).toEqual(EASE.OUT);
    expect(ENGINE_DEFAULTS.SWING_EASE).toEqual(EASE.SWING);
    expect(ENGINE_DEFAULTS.CUSTOM_TUNING).toEqual(CUSTOM_TUNING);
    expect(ENGINE_DEFAULTS.CUSTOM_RANGES).toEqual({
      speed: { min: RANGES.speed.min, max: RANGES.speed.max },
      intensity: { min: RANGES.intensity.min, max: RANGES.intensity.max },
    });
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
      for (const track of tracks) expect(Object.keys(choreography.parts)).toContain(track.part);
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
            // A whole turn, or a step of the part's symmetry: the same frame.
            const steps = values!.at(-1)! * (choreography.parts[track.part].symmetry ?? 1);
            expect(values![0]).toBe(0);
            expect(Math.abs(steps - Math.round(steps))).toBeLessThan(1e-9);
            continue;
          }
          const rest = key.startsWith("scale") ? 1 : 0;
          expect(values![0]).toBe(rest);
          expect(values!.at(-1)).toBe(rest);
        }
      }
    });

    it("is a short hover animation: about 400 to 900 ms", () => {
      for (const track of tracks) expect(Object.keys(choreography.parts)).toContain(track.part);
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
      // And at the slider's lowest (a turn's shrink is not scaled down with it).
      expect(overflow(choreography, icon.nodes, RANGES.intensity.min)).toBeLessThanOrEqual(1e-9);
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

/** How far a part's outline is from itself turned one step of its symmetry (0: identical). */
function asymmetry(points: [number, number][], [px, py]: [number, number], symmetry: number) {
  const a = (2 * Math.PI) / symmetry;
  let worst = 0;
  for (const [x, y] of points) {
    const [dx, dy] = [x - px, y - py];
    const [qx, qy] = [px + dx * Math.cos(a) - dy * Math.sin(a), py + dx * Math.sin(a) + dy * Math.cos(a)];
    worst = Math.max(worst, Math.min(...points.map(([u, v]) => Math.hypot(u - qx, v - qy))));
  }
  return worst;
}

describe("partial turns", () => {
  it.each(
    Object.entries(HAND_MADE).flatMap(([name, choreography]) =>
      Object.entries(choreography.parts)
        .filter(([, part]) => part.symmetry)
        .map(([part]) => [name, part] as const),
    ),
  )("%s's %s looks the same turned one step of its symmetry", (name, part) => {
    const { nodes } = getIcon(name)!;
    const choreography = HAND_MADE[name];
    const { pivot = [12, 12], symmetry } = choreography.parts[part];
    const points = shapesByPart(choreography, nodes.length)[part].flatMap((i) => shapePoints(nodes[i]));
    // Within a tenth of a unit or so (the outline is sampled, and Lucide's curves are drawn by hand).
    expect(asymmetry(points, pivot, symmetry!)).toBeLessThan(0.15);
  });

  it("lets a turning part shrink on the same track, so its corners stay in the box (refresh-cw)", () => {
    const { nodes } = getIcon("refresh-cw")!;
    // Two-fold: half a turn is the same frame.
    const arrows = { pivot: [12, 12] as [number, number], symmetry: 2 };
    expect(asymmetry(nodes.flatMap(shapePoints), arrows.pivot, arrows.symmetry)).toBeLessThan(1e-6);
    const turnOnly: Choreography = {
      parts: { arrows },
      steps: [[{ part: "arrows", keyframes: { turn: [0, 0.5] }, duration: 0.7, ease: EASE.IN_OUT }]],
      maxIntensity: 2,
    };
    const turnAndShrink: Choreography = {
      parts: { arrows },
      steps: [
        [
          {
            part: "arrows",
            keyframes: { turn: [0, 0.1, 0.4, 0.5], scale: [1, 0.86, 0.86, 1] },
            times: [0, 0.25, 0.75, 1],
            ease: [EASE.IN_OUT, [0, 0, 1, 1], EASE.OUT],
            duration: 0.7,
          },
        ],
      ],
      maxIntensity: 2,
    };
    // The arrowheads' corners sweep past the box mid-turn, unless the arrows shrink as they turn.
    expect(overflow(turnOnly, nodes, 1)).toBeGreaterThan(1);
    for (const intensity of [RANGES.intensity.min, 1, 2]) {
      expect(overflow(turnAndShrink, nodes, intensity)).toBeLessThanOrEqual(1e-9);
    }
  });
});

describe("whole-icon fallbacks", () => {
  const icons = getAllIcons();

  describe.each(Object.entries(WHOLE_ICON))("%s", (_, choreography) => {
    const [track] = choreography.steps.flat();

    it("moves the whole icon, draws nothing, and ends on the static frame", () => {
      expect(choreography.steps.flat()).toHaveLength(1);
      expect(choreography.parts[track.part].shapes).toBeUndefined();
      expect(track.draw).toBeUndefined();
      for (const [key, values] of Object.entries(track.keyframes!)) {
        const rest = key.startsWith("scale") ? 1 : 0;
        expect(values![0]).toBe(rest);
        expect(values!.at(-1)).toBe(rest);
      }
      expect(track.duration).toBeGreaterThanOrEqual(0.4);
      expect(track.duration).toBeLessThanOrEqual(0.9);
    });

    it("keeps every Lucide icon inside the box (or no further out than it already is), at every intensity", () => {
      expect(icons.length).toBeGreaterThan(1000);
      // The icon at rest: one pose, no move.
      const still: Choreography = { ...choreography, steps: [[{ part: track.part, keyframes: { x: [0, 0] }, duration: 1 }]] };
      const outside = icons.filter(({ nodes }) => {
        const atRest = Math.max(0, overflow(still, nodes, 1));
        return [RANGES.intensity.min, choreography.maxIntensity].some(
          (intensity) => overflow(choreography, nodes, intensity) > atRest + 1e-9,
        );
      });
      expect(outside.map((icon) => icon.name)).toEqual([]);
      // Every icon's outline, three times over: seconds, more on a busy machine.
    }, 60_000);
  });
});
