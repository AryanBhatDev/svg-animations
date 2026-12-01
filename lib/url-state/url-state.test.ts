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

  it("round-trips a tuned config", () => {
    const tuned: IconConfig = {
      trigger: "mount",
      loop: true,
      speed: 1.5,
      intensity: 0.75,
      size: 48,
      strokeWidth: 2,
      color: "#ff6600",
    };
    const query = configToSearchParams(tuned, bell);
    expect(query).toBe("trigger=mount&loop=1&speed=1.5&intensity=0.75&size=48&stroke=2&color=ff6600");
    expect(parse(query)).toEqual(tuned);
  });

  it("leaves out only the params at the icon's own defaults", () => {
    expect(configToSearchParams({ ...bell.defaults, speed: 2 }, bell)).toBe("speed=2");
    // An icon whose motion loops by default writes loop=0 when it is turned off.
    const looping = tuningFor({ ...bell, defaults: { trigger: "mount", loop: true } });
    expect(configToSearchParams(looping.defaults, looping)).toBe("");
    expect(configToSearchParams({ ...looping.defaults, loop: false }, looping)).toBe("loop=0");
    expect(parse("loop=0", looping).loop).toBe(false);
    expect(parse("", looping)).toMatchObject({ trigger: "mount", loop: true });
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
      parse("trigger=loop&loop=yes&speed=fast&intensity=&size=NaN&stroke=Infinity&color=red&foo=1"),
    ).toEqual(bell.defaults);
    expect(parse("color=currentColor").color).toBe("currentColor");
    expect(parse("color=FF6600").color).toBe("#ff6600");
  });

  it("clamps and snaps numbers to the icon's own ranges", () => {
    expect(parse("speed=9&intensity=9&size=1000&stroke=9")).toMatchObject({
      speed: 2,
      intensity: 1.5,
      size: 128,
      strokeWidth: 2.5,
    });
    expect(parse("speed=0&intensity=0&size=1&stroke=0")).toMatchObject({
      speed: 0.5,
      intensity: 0.5,
      size: 16,
      strokeWidth: 1,
    });
    expect(parse("speed=1.234&stroke=1.6&size=40.4")).toMatchObject({ speed: 1.25, strokeWidth: 1.5, size: 40 });
  });

  it("keeps hidden dials at the icon's defaults", () => {
    const fixed = tuningFor({ ...bell, dials: { intensity: false, loop: false } });
    expect(parse("intensity=1.4&loop=1", fixed)).toMatchObject({ intensity: 1, loop: false });
    expect(parse("loop=infinite", fixed).loop).toBe(false);
  });

  it("reads an icon's declared dials and its defaults for any field", () => {
    const tuning = tuningFor({ ...bell, defaults: { size: 32, strokeWidth: 2, color: "#ff6600" } });
    expect(tuning.dials).toEqual(bell.dials);
    expect(tuning.defaults).toMatchObject({ size: 32, strokeWidth: 2, color: "#ff6600" });
    expect(configToSearchParams(tuning.defaults, tuning)).toBe("");
  });

  it("ignores the old mode and layer params", () => {
    expect(parse("mode=normal&layer=draw_parts_0.08_after_0_0_0_t_0.5_0.22_1_0.36_1&abs=1")).toEqual(bell.defaults);
  });

  it("builds editor links", () => {
    expect(editorHref("bell")).toBe("/icons/bell");
    expect(editorHref("bell", "?speed=2")).toBe("/icons/bell?speed=2");
    expect(editorHref("bell", "speed=2")).toBe("/icons/bell?speed=2");
  });
});
