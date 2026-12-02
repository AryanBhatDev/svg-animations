// Panel seam: the editor's DialKit panel config for an icon, and the mapping
// between DialKit's values and the icon's config (both ways).
import { describe, expect, it } from "vitest";
import { getIcon } from "@/lib/catalog";
import type { IconTuning } from "@/lib/config";
import { configFromPanel, panelConfig, panelLayout, panelValues } from "./panel";

const tuningOf = (name: string): IconTuning => {
  const { defaults, ranges, dials, overshoot, easing } = getIcon(name)!;
  return { defaults, ranges, dials, overshoot, easing };
};
const bell = tuningOf("bell");
const settings = tuningOf("settings");
const arrow = tuningOf("arrow-right");

describe("panelConfig", () => {
  it("lists the dials in order: actions, Trigger, Timing, Intensity, Loop, Repeat delay, Style, Colour", () => {
    expect(Object.keys(panelConfig(bell, { custom: false, count: false, repeats: true }))).toEqual([
      "replay",
      "reset",
      "trigger",
      "Timing",
      "intensity",
      "loop",
      "repeatDelay",
      "size",
      "strokeWidth",
      "absoluteStrokeWidth",
      "Colour",
    ]);
  });

  it("hides Repeat delay while Loop is Off", () => {
    expect(bell.defaults.loop).toBe(false);
    expect(Object.keys(panelConfig(bell))).not.toContain("repeatDelay");
    expect(panelValues(bell.defaults, bell)).not.toHaveProperty("repeatDelay");
  });

  it("starts Timing at Authored: Duration, Easing and Delay, no curve", () => {
    const { Timing } = panelConfig(bell);
    expect(Object.keys(Timing)).toEqual(["duration", "easing", "delay"]);
    expect(Timing.duration).toEqual([0.86, 0.43, 1.72, 0.01]);
    expect(Timing.easing).toMatchObject({ type: "select", default: "authored" });
  });

  it("shows the curve once Easing is Custom, and Count once Loop is Count", () => {
    const config = panelConfig(bell, { custom: true, count: true, repeats: true });
    expect(Object.keys(config.Timing)).toEqual(["duration", "easing", "curve", "delay"]);
    expect(config.Timing.curve).toMatchObject({ type: "easing", ease: [0.4, 0, 0.2, 1] });
    expect(Object.keys(config)).toContain("count");
    expect(config.count).toEqual([3, 2, 10, 1]);
  });

  it("leaves out the dials an icon doesn't support", () => {
    const keys = Object.keys(panelConfig(settings));
    expect(keys).not.toContain("intensity");
    expect(keys).toContain("loop");
  });
});

describe("configFromPanel", () => {
  it("reads Authored as the icon's own easing", () => {
    expect(configFromPanel({ Timing: { easing: "authored" } }, bell).easing).toBe("authored");
  });

  it("reads a custom curve, spring and physical spring from DialKit's transition", () => {
    const custom = (curve: object) => configFromPanel({ Timing: { easing: "custom", curve } as never }, bell).easing;
    expect(custom({ type: "easing", duration: 0.3, ease: [0.3, 0.1, 0.2, 1] })).toEqual([0.3, 0.1, 0.2, 1]);
    expect(custom({ type: "spring", visualDuration: 0.3, bounce: 0.2 })).toEqual({ type: "spring", bounce: 0.2 });
    expect(custom({ type: "spring", stiffness: 200, damping: 40, mass: 1 })).toEqual({
      type: "physics",
      stiffness: 200,
      damping: 40,
      mass: 1,
    });
  });

  it("picks a curve as soon as Custom is chosen, before DialKit shows one", () => {
    expect(configFromPanel({ Timing: { easing: "custom" } }, bell).easing).toEqual([0.4, 0, 0.2, 1]);
  });

  it("clamps a curve to the icon's safe overshoot (none for an arrow)", () => {
    const curve = { type: "easing", duration: 0.3, ease: [0.3, -2, 0.2, 3] };
    expect(configFromPanel({ Timing: { easing: "custom", curve } as never }, arrow).easing).toEqual([0.3, 0, 0.2, 1]);
  });

  it("reads Loop Count with its count, and the timing numbers", () => {
    const config = configFromPanel({ loop: "count", count: 4, Timing: { duration: 1, delay: 0.5 }, repeatDelay: 1 }, bell);
    expect(config).toMatchObject({ loop: 4, duration: 1, delay: 0.5, repeatDelay: 1 });
    expect(configFromPanel({ loop: "count" }, bell).loop).toBe(3);
  });
});

describe("panelValues", () => {
  it("round-trips every dial through the panel", () => {
    const tuned = {
      ...bell.defaults,
      trigger: "click" as const,
      loop: 5,
      duration: 1.1,
      easing: { type: "physics" as const, stiffness: 300, damping: 30, mass: 1 },
      delay: 0.25,
      repeatDelay: 1.5,
      intensity: 1.25,
      size: 40,
      strokeWidth: 2,
      absoluteStrokeWidth: true,
      color: "#ff0000",
    };
    const values = panelValues(tuned, bell);
    expect(values.Timing.curve).toEqual({ type: "spring", stiffness: 300, damping: 30, mass: 1 });
    expect(configFromPanel({ ...values, Colour: { useCustomColor: true, color: "#ff0000" } }, bell)).toEqual(tuned);
    expect(panelLayout(tuned)).toEqual({ custom: true, count: true, repeats: true });
  });

  it("gives DialKit's curve the config's Duration, so one Duration drives both", () => {
    const values = panelValues({ ...bell.defaults, duration: 1.2, easing: [0.3, 0, 0.2, 1] }, bell);
    expect(values.Timing.curve).toEqual({ type: "easing", duration: 1.2, ease: [0.3, 0, 0.2, 1] });
    expect(panelValues({ ...bell.defaults, easing: { type: "spring", bounce: 0.2 } }, bell).Timing.curve).toEqual({
      type: "spring",
      visualDuration: 0.86,
      bounce: 0.2,
    });
  });
});
