// Config seam: an icon's tuning (defaults, ranges, dials, easing limits) and
// fitConfig/fitEasing, which keep any candidate inside them.
import { describe, expect, it } from "vitest";
import { getIcon } from "@/lib/catalog";
import { durationRange, easingRanges, fitConfig, fitEasing, isLoop, slider, tuningFor } from "@/lib/config";
import { ENGINE_LIMITS } from "@/lib/engine/runtime";

const bell = getIcon("bell")!;

describe("tuning", () => {
  it("defaults Duration to the icon's designed cycle, tunable from twice as fast to half as fast", () => {
    expect(bell.defaults.duration).toBe(0.86);
    expect(bell.ranges.duration).toEqual({ min: 0.43, max: 1.72, step: 0.01 });
    expect(durationRange(0.75)).toEqual({ min: 0.38, max: 1.5, step: 0.01 });
    // The runtime's own limits on pace.
    expect(ENGINE_LIMITS.PACE).toEqual({ min: 0.5, max: 2 });
  });

  it("starts at the authored easing, no delay, a 0.6 s repeat delay and a relative stroke", () => {
    expect(bell.defaults).toMatchObject({ easing: "authored", delay: 0, repeatDelay: 0.6, absoluteStrokeWidth: false });
  });

  it("offers Repeat delay only on an icon that loops", () => {
    expect(bell.dials.repeatDelay).toBe(bell.dials.loop);
    const once = tuningFor({ ...bell, dials: { intensity: true, loop: false } });
    expect(once.dials.repeatDelay).toBe(false);
    expect(fitConfig({ repeatDelay: 2 }, once).repeatDelay).toBe(0.6);
  });

  it("gives the easing limits from the icon's overshoot", () => {
    expect(easingRanges(0)).toMatchObject({ y: { min: -0, max: 1 }, bounce: { min: 0, max: 0 } });
    const roomy = easingRanges(1);
    expect(roomy.y).toMatchObject({ min: -1, max: 2 });
    expect(roomy.bounce.max).toBeGreaterThan(0.9);
    expect(bell.easing.bounce.max).toBeGreaterThan(0);
    expect(bell.easing.bounce.max).toBeLessThan(roomy.bounce.max);
    expect(bell.easing.stiffness).toMatchObject({ min: 1, max: 1000 });
  });
});

describe("Loop", () => {
  it("is Off, On, Infinite or a whole count from 2 to 10", () => {
    for (const loop of [false, true, "infinite", 2, 10]) expect(isLoop(loop)).toBe(true);
    for (const loop of [1, 11, 2.5, "forever", null]) expect(isLoop(loop)).toBe(false);
    expect(fitConfig({ loop: 12 }, bell).loop).toBe(10);
  });
});

describe("fitEasing", () => {
  it("keeps the authored easing and a safe curve as they are", () => {
    expect(fitEasing("authored", 0.2)).toBe("authored");
    expect(fitEasing([0.4, 0, 0.2, 1], 0)).toEqual([0.4, 0, 0.2, 1]);
  });

  it("is undefined for anything that is no easing", () => {
    for (const value of [undefined, "linear", [1, 2, 3], ["a", 0, 1, 1], { type: "tween" }, 4]) {
      expect(fitEasing(value, 0.2)).toBeUndefined();
    }
  });

  it("clamps a spring's numbers into range, then damps it to the icon's overshoot", () => {
    expect(fitEasing({ type: "physics", stiffness: 9999, damping: 999, mass: 0 }, 1)).toEqual({
      type: "physics",
      stiffness: 1000,
      damping: 100,
      mass: 0.1,
    });
    // No room at all: critically damped (damping ratio 1) or more.
    const held = fitEasing({ type: "physics", stiffness: 400, damping: 2, mass: 1 }, 0) as {
      stiffness: number;
      damping: number;
      mass: number;
    };
    expect(held.damping / (2 * Math.sqrt(held.stiffness * held.mass))).toBeGreaterThanOrEqual(1);
    // Damping at its most, the stiffness gives way instead.
    const stiff = fitEasing({ type: "physics", stiffness: 1000, damping: 1, mass: 10 }, 0) as typeof held;
    expect(stiff.damping).toBe(100);
    expect(stiff.stiffness).toBeLessThan(1000);
    expect(stiff.damping / (2 * Math.sqrt(stiff.stiffness * stiff.mass))).toBeGreaterThanOrEqual(1);
  });
});

describe("slider", () => {
  it("is the editor's DialKit slider tuple over a range: value, min, max, step", () => {
    expect(slider(1.2, { min: 0.5, max: 2, step: 0.05 })).toEqual([1.2, 0.5, 2, 0.05]);
  });
});
