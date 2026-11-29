import { describe, expect, it } from "vitest";
import { type AnimatedIconConfig, defaultConfig, defaultLayer } from "@/lib/config";
import { configFromSearchParams, configToSearchParams, editorHref } from "@/lib/url-state";

const roundTrip = (config: AnimatedIconConfig) =>
  configFromSearchParams(new URLSearchParams(configToSearchParams(config)));

describe("URL state", () => {
  it("encodes the default config as no params, and no params as the default config", () => {
    expect(configToSearchParams(defaultConfig)).toBe("");
    expect(configFromSearchParams(new URLSearchParams(""))).toEqual(defaultConfig);
  });

  it("round-trips trigger and style through readable params", () => {
    const config: AnimatedIconConfig = {
      ...defaultConfig,
      trigger: "loop",
      style: { size: 48, strokeWidth: 1.5, absoluteStrokeWidth: true, color: "#10B981" },
    };
    expect(configToSearchParams(config)).toBe("trigger=loop&size=48&stroke=1.5&abs=1&color=10B981");
    expect(roundTrip(config)).toEqual(config);
  });

  it("round-trips up to three layers, each a single param", () => {
    const config: AnimatedIconConfig = {
      ...defaultConfig,
      layers: [
        defaultLayer,
        {
          preset: "pop",
          target: "whole",
          stagger: 0,
          start: "together",
          transition: { type: "spring", bounce: 0.4, visualDuration: 0.3 },
          delay: 0.25,
          repeat: Infinity,
          repeatDelay: 1,
        },
        {
          preset: "wiggle",
          target: "parts",
          stagger: 0.05,
          start: "after",
          transition: { type: "tween", duration: 1.2, ease: [0.5, -0.5, 0.25, 1.5] },
          delay: 0,
          repeat: 3,
          repeatDelay: 0.5,
        },
      ],
    };
    const query = configToSearchParams(config);
    expect(new URLSearchParams(query).getAll("layer")).toEqual([
      "draw_parts_0.08_after_0_0_0_t_0.5_0.22_1_0.36_1",
      "pop_whole_0_together_0.25_inf_1_s_0.4_0.3",
      "wiggle_parts_0.05_after_0_3_0.5_t_1.2_0.5_-0.5_0.25_1.5",
    ]);
    expect(query).not.toMatch(/%/);
    expect(roundTrip(config)).toEqual(config);
  });

  it("links to an icon's editor with a config, a query string, or nothing", () => {
    expect(editorHref("bell")).toBe("/icons/bell");
    expect(editorHref("bell", defaultConfig)).toBe("/icons/bell");
    expect(editorHref("bell", { ...defaultConfig, trigger: "loop" })).toBe("/icons/bell?trigger=loop");
    expect(editorHref("bell", "?trigger=loop&size=48")).toBe("/icons/bell?trigger=loop&size=48");
    expect(editorHref("bell", "trigger=loop")).toBe("/icons/bell?trigger=loop");
    expect(editorHref("bell", "")).toBe("/icons/bell");
  });

  it("omits layers that equal the default", () => {
    expect(configToSearchParams({ ...defaultConfig, layers: [defaultLayer] })).toBe("");
  });

  describe("falls back to defaults", () => {
    const parse = (query: string) => configFromSearchParams(new URLSearchParams(query));

    it("ignores unknown params and unknown enum values", () => {
      expect(parse("foo=bar&trigger=explode&abs=maybe")).toEqual(defaultConfig);
    });

    it("replaces non-numeric and malformed style values with the default", () => {
      expect(parse("size=big&stroke=&color=not-a-colour").style).toEqual(defaultConfig.style);
      expect(parse("color=currentColor").style.color).toBe("currentColor");
      expect(parse("color=fff").style.color).toBe("#fff");
    });

    it("clamps out-of-range numbers to the editor panel's ranges", () => {
      const { style, layers } = parse(
        "size=99999&stroke=-3&layer=pop_whole_9_after_-1_2.5_100_s_7_0",
      );
      expect(style.size).toBe(256);
      expect(style.strokeWidth).toBe(0.25);
      expect(layers[0]).toMatchObject({
        stagger: 1,
        delay: 0,
        repeat: 3,
        repeatDelay: 5,
        transition: { type: "spring", bounce: 1, visualDuration: 0.01 },
      });
      expect(parse("size=2&layer=pop_whole_0_after_9_50_0").layers[0]).toMatchObject({ delay: 5, repeat: 10 });
      expect(parse("size=2").style.size).toBe(8);
    });

    it("snaps numbers to the panel's slider steps, so a link opens exactly as the panel shows it", () => {
      const { style, layers } = parse("size=40.4&stroke=1.3&layer=pop_parts_0.123_after_0.33_2_1.01");
      expect(style).toMatchObject({ size: 40, strokeWidth: 1.25 });
      expect(layers[0]).toMatchObject({ stagger: 0.12, delay: 0.35, repeat: 2, repeatDelay: 1 });
    });

    it("replaces an unknown preset, target or start rule with the default layer's", () => {
      expect(parse("layer=teleport_sideways_0.08_never").layers).toEqual([defaultLayer]);
    });

    it("fills a partial layer from the default layer", () => {
      expect(parse("layer=rotate_whole").layers).toEqual([
        { ...defaultLayer, preset: "rotate", target: "whole" },
      ]);
    });

    it("replaces a malformed transition with the default layer's", () => {
      expect(parse("layer=pop_whole_0_after_0_0_0_s_x").layers[0].transition).toEqual(
        defaultLayer.transition,
      );
      expect(parse("layer=pop_whole_0_after_0_0_0_q_1").layers[0].transition).toEqual(
        defaultLayer.transition,
      );
    });

    it("keeps only the first three layers", () => {
      const layers = parse(
        ["draw", "pop", "rotate", "shake"].map((p) => `layer=${p}`).join("&"),
      ).layers;
      expect(layers.map((l) => l.preset)).toEqual(["draw", "pop", "rotate"]);
    });
  });
});
