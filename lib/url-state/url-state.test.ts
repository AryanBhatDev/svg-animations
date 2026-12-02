import { describe, expect, it } from "vitest";
import { getIcon } from "@/lib/catalog";
import { type IconConfig, type IconTuning, tuningFor } from "@/lib/config";
import { configFromSearchParams, configToSearchParams, editorHref } from "@/lib/url-state";

const bell = getIcon("bell")!;
const parse = (query: string, tuning: IconTuning = bell) => configFromSearchParams(new URLSearchParams(query), tuning);

describe("URL state", () => {
  it("leaves an untuned icon's query empty", () => {
    expect(configToSearchParams(bell.defaults, bell)).toBe("");
    expect(parse("")).toEqual(bell.defaults);
  });

  it("opens an icon on Mount: a link without trigger plays on mount, Hover is written out", () => {
    expect(parse("").trigger).toBe("mount");
    expect(parse("trigger=mount").trigger).toBe("mount");
    expect(configToSearchParams({ ...bell.defaults, trigger: "hover" }, bell)).toBe("trigger=hover");
    expect(parse("trigger=hover").trigger).toBe("hover");
  });

  it("round-trips a tuned config", () => {
    const tuned: IconConfig = {
      trigger: "hover",
      loop: true,
      duration: 0.6,
      easing: [0.4, 0, 0.2, 1],
      delay: 0.2,
      repeatDelay: 1,
      intensity: 0.75,
      size: 48,
      strokeWidth: 2,
      absoluteStrokeWidth: true,
      color: "#ff6600",
    };
    const query = configToSearchParams(tuned, bell);
    expect(query).toBe(
      "trigger=hover&loop=1&duration=0.6&ease=0.4,0,0.2,1&delay=0.2&repeatDelay=1&intensity=0.75&size=48&stroke=2&absolute=1&color=ff6600",
    );
    expect(parse(query)).toEqual(tuned);
  });

  it("writes springs short and readable, and reads them back", () => {
    const spring = { ...bell.defaults, easing: { type: "spring" as const, bounce: 0.2 } };
    expect(configToSearchParams(spring, bell)).toBe("ease=spring:0.2");
    expect(parse("ease=spring:0.2")).toEqual(spring);
    const physics = { ...bell.defaults, easing: { type: "physics" as const, stiffness: 300, damping: 30, mass: 1 } };
    expect(configToSearchParams(physics, bell)).toBe("ease=physics:300,30,1");
    expect(parse("ease=physics:300,30,1")).toEqual(physics);
    // An encoded link reads the same.
    expect(parse("ease=physics%3A300%2C30%2C1")).toEqual(physics);
    expect(parse("ease=authored").easing).toBe("authored");
  });

  it("falls back to the authored easing for an unreadable one", () => {
    for (const ease of ["0.4,0,0.2", "0.4,0,x,1", "spring:", "spring:a", "physics:1,2", "bounce:0.3", "", "linear"]) {
      expect(parse(`ease=${ease}`).easing, ease).toBe("authored");
    }
  });

  it("holds a custom easing to the icon's safe overshoot", () => {
    const { overshoot } = bell;
    expect(overshoot).toBeGreaterThan(0);
    expect(overshoot).toBeLessThan(1);
    // A curve's x within 0 to 1, its y within -overshoot to 1 + overshoot.
    expect(parse("ease=-1,-5,2,5").easing).toEqual([0, -overshoot, 1, 1 + overshoot]);
    // A spring's bounce stops at the icon's most.
    const { bounce } = parse("ease=spring:1").easing as { bounce: number };
    expect(bounce).toBeLessThan(1);
    expect(bounce).toBeGreaterThan(0);
    expect(parse("ease=spring:-3").easing).toEqual({ type: "spring", bounce: 0 });
    // A loose physical spring is damped enough to overshoot no more than allowed.
    const physics = parse("ease=physics:5000,0,99").easing as { stiffness: number; damping: number; mass: number };
    expect(physics.mass).toBe(10);
    expect(physics.damping).toBeGreaterThan(1);
    const ratio = physics.damping / (2 * Math.sqrt(physics.stiffness * physics.mass));
    const peak = Math.exp((-Math.PI * ratio) / Math.sqrt(1 - ratio ** 2));
    expect(peak).toBeLessThanOrEqual(overshoot);
  });

  it("gives an icon that can't overshoot no bounce at all", () => {
    const arrow = getIcon("arrow-right")!;
    expect(arrow.overshoot).toBe(0);
    expect(parse("ease=spring:0.8", arrow).easing).toEqual({ type: "spring", bounce: 0 });
    expect(parse("ease=0.3,-1,0.7,2", arrow).easing).toEqual([0.3, 0, 0.7, 1]);
  });

  it("writes a counted Loop as its count, clamped to 2 to 10", () => {
    expect(configToSearchParams({ ...bell.defaults, loop: 3 }, bell)).toBe("loop=3");
    expect(parse("loop=3").loop).toBe(3);
    expect(parse("loop=99").loop).toBe(10);
    expect(parse("loop=2.6").loop).toBe(3);
    expect(parse("loop=-4").loop).toBe(2);
  });

  it("leaves out only the params at the icon's own defaults", () => {
    expect(configToSearchParams({ ...bell.defaults, duration: 1.2 }, bell)).toBe("duration=1.2");
    // An icon whose motion loops by default writes loop=0 when it is turned off.
    const looping = tuningFor({ ...bell, defaults: { trigger: "click", loop: true } });
    expect(configToSearchParams(looping.defaults, looping)).toBe("");
    expect(configToSearchParams({ ...looping.defaults, loop: false }, looping)).toBe("loop=0");
    expect(parse("loop=0", looping).loop).toBe(false);
    expect(parse("", looping)).toMatchObject({ trigger: "click", loop: true });
  });

  it("writes Infinite as loop=infinite, and still reads the old loop=1 as On", () => {
    const infinite = { ...bell.defaults, loop: "infinite" as const };
    expect(configToSearchParams(infinite, bell)).toBe("loop=infinite");
    expect(parse("loop=infinite").loop).toBe("infinite");
    expect(parse("loop=1").loop).toBe(true);
    expect(parse("loop=forever").loop).toBe(bell.defaults.loop);
    // An icon that loops infinitely by default writes loop=1 for On and loop=0 for Off.
    const ringing = tuningFor({ ...bell, defaults: { loop: "infinite" } });
    expect(configToSearchParams(ringing.defaults, ringing)).toBe("");
    expect(configToSearchParams({ ...ringing.defaults, loop: true }, ringing)).toBe("loop=1");
    expect(configToSearchParams({ ...ringing.defaults, loop: false }, ringing)).toBe("loop=0");
  });

  it("falls back to the defaults for bad values and ignores unknown params", () => {
    expect(
      parse(
        "trigger=loop&loop=yes&duration=fast&delay=&repeatDelay=x&intensity=&size=NaN&stroke=Infinity&absolute=yes&color=red&foo=1",
      ),
    ).toEqual(bell.defaults);
    expect(parse("color=currentColor").color).toBe("currentColor");
    expect(parse("color=FF6600").color).toBe("#ff6600");
  });

  it("clamps and snaps numbers to the icon's own ranges", () => {
    // Bell's cycle is 0.86 s: Duration runs from 0.43 (twice as fast) to 1.72 (half as fast).
    expect(bell.defaults.duration).toBe(0.86);
    expect(parse("duration=9&delay=9&repeatDelay=9&intensity=9&size=1000&stroke=9")).toMatchObject({
      duration: 1.72,
      delay: 5,
      repeatDelay: 5,
      intensity: 1.5,
      size: 128,
      strokeWidth: 2.5,
    });
    expect(parse("duration=0&delay=-1&repeatDelay=-1&intensity=0&size=1&stroke=0")).toMatchObject({
      duration: 0.43,
      delay: 0,
      repeatDelay: 0,
      intensity: 0.5,
      size: 16,
      strokeWidth: 1,
    });
    expect(parse("duration=0.7777&delay=0.33&stroke=1.6&size=40.4")).toMatchObject({
      duration: 0.78,
      delay: 0.35,
      strokeWidth: 1.5,
      size: 40,
    });
  });

  it("keeps hidden dials at the icon's defaults", () => {
    const fixed = tuningFor({ ...bell, dials: { intensity: false, loop: false } });
    expect(parse("intensity=1.4&loop=1&repeatDelay=2", fixed)).toMatchObject({ intensity: 1, loop: false, repeatDelay: 0.6 });
    expect(parse("loop=infinite", fixed).loop).toBe(false);
    expect(parse("loop=4", fixed).loop).toBe(false);
    expect(fixed.dials.repeatDelay).toBe(false);
  });

  it("reads an icon's declared dials and its defaults for any field", () => {
    const tuning = tuningFor({ ...bell, defaults: { size: 32, strokeWidth: 2, color: "#ff6600" } });
    expect(tuning.dials).toEqual({ ...bell.dials, repeatDelay: bell.dials.loop });
    expect(tuning.defaults).toMatchObject({ size: 32, strokeWidth: 2, color: "#ff6600" });
    expect(configToSearchParams(tuning.defaults, tuning)).toBe("");
  });

  it("ignores the old mode, layer and speed params", () => {
    expect(parse("mode=normal&layer=draw_parts_0.08_after_0_0_0_t_0.5_0.22_1_0.36_1&abs=1")).toEqual(bell.defaults);
    expect(parse("speed=2")).toEqual(bell.defaults);
  });

  it("builds editor links", () => {
    expect(editorHref("bell")).toBe("/icons/bell");
    expect(editorHref("bell", "?duration=1")).toBe("/icons/bell?duration=1");
    expect(editorHref("bell", "duration=1")).toBe("/icons/bell?duration=1");
  });
});
