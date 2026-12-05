// Icon source seam: an icon's three files (art, metadata, motion) are read
// into a catalog entry, or rejected with the reason.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { type IconMotionFile, parseArt, readIcon, validateArt, validateMetadata, validateMotion } from "./source";
import bellMotion from "@/icons/bell.motion";

const bellSvg = readFileSync("icons/bell.svg", "utf8");
const bellJson = JSON.parse(readFileSync("icons/bell.json", "utf8"));

const ROOT =
  '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">';
const svg = (inner: string, root = ROOT) => `${root}${inner}</svg>`;

describe("icon source: bell", () => {
  it("passes validation as it is checked in", () => {
    expect(validateArt(bellSvg)).toEqual([]);
    expect(validateMetadata(bellJson, "bell")).toEqual([]);
    expect(validateMotion(bellMotion, parseArt(bellSvg))).toEqual([]);
  });

  it("reads into a catalog entry with its parts as groups", () => {
    const icon = readIcon({ name: "bell", svg: bellSvg, metadata: bellJson, motion: bellMotion });
    expect(icon.name).toBe("bell");
    expect(icon.title).toBe("Bell");
    expect(icon.art.map(([tag, attrs]) => [tag, attrs["data-part"]])).toEqual([
      ["g", "body"],
      ["g", "clapper"],
    ]);
  });

  it("reads the dials and defaults its motion file declares, apart from the motion", () => {
    const icon = readIcon({ name: "bell", svg: bellSvg, metadata: bellJson, motion: bellMotion });
    expect(icon.dials).toEqual({ intensity: true, loop: true });
    expect(icon.defaults).toEqual({});
    expect(icon.motion).not.toHaveProperty("dials");
    expect(icon.motion).not.toHaveProperty("defaults");
  });
});

describe("icon source: art format", () => {
  const ok = '<g data-part="a"><path d="M4 4h16" /></g><circle cx="12" cy="14" r="4" />';

  it("accepts parts and a static remainder", () => {
    expect(validateArt(svg(ok))).toEqual([]);
    expect(parseArt(svg(ok))).toEqual([
      ["g", { "data-part": "a" }, [["path", { d: "M4 4h16" }]]],
      ["circle", { cx: 12, cy: 14, r: 4 }],
    ]);
  });

  it.each([
    ["a wrong viewBox", svg(ok, ROOT.replace("0 0 24 24", "0 0 32 32"))],
    ["a 2 px stroke", svg(ok, ROOT.replace('stroke-width="1.5"', 'stroke-width="2"'))],
    ["square caps", svg(ok, ROOT.replace('stroke-linecap="round"', 'stroke-linecap="square"'))],
    ["an id on the root", svg(ok, ROOT.replace("<svg", '<svg id="Layer_1"'))],
    ["a transform on the root", svg(ok, ROOT.replace("<svg", '<svg transform="scale(2)"'))],
    ["a fill", svg('<path d="M4 4h16" fill="currentColor" />')],
    ["a transform on a shape", svg('<path d="M4 4h16" transform="rotate(4)" />')],
    ["editor metadata", svg('<metadata>x</metadata><path d="M4 4h16" />')],
    ["a comment", svg('<!-- drawn in x --><path d="M4 4h16" />')],
    ["a stroke inside the padding", svg('<path d="M1 4h16" />')],
    ["a part with no name", svg('<g><path d="M4 4h16" /></g>')],
    ["a part named twice", svg('<g data-part="a"><path d="M4 4h4" /></g><g data-part="a"><path d="M4 8h4" /></g>')],
    ["a nested group", svg('<g data-part="a"><g data-part="b"><path d="M4 4h4" /></g></g>')],
    ["no shapes", svg("")],
  ])("rejects %s", (_, art) => {
    expect(validateArt(art).length).toBeGreaterThan(0);
  });
});

describe("icon source: metadata", () => {
  it.each([
    ["no title", { ...bellJson, title: undefined }],
    ["no tags", { ...bellJson, tags: undefined }],
    ["no aliases", { ...bellJson, aliases: undefined }],
    ["no categories", { ...bellJson, categories: [] }],
    ["a category outside the fixed list", { ...bellJson, categories: ["Notifications"] }],
    ["a name that isn't its file name", { ...bellJson, name: "bell-ring" }],
    ["a name that isn't kebab-case", { ...bellJson, name: "Bell" }],
  ])("rejects %s", (_, metadata) => {
    expect(validateMetadata(metadata, "bell").length).toBeGreaterThan(0);
  });
});

describe("icon source: motion", () => {
  const art = parseArt(bellSvg);
  const swing = (part: string): IconMotionFile => ({
    parts: { [part]: { pivot: [12, 3] } },
    steps: [[{ part, keyframes: { rotate: [0, 8, 0] }, duration: 0.6 }]],
    intensity: { min: 0.5, max: 1.5 },
    seamless: true,
    dials: { intensity: true, loop: true },
  });

  it("holds the designed cycle to 400–900 ms (the motion brief's Short rule)", () => {
    const lasting = (duration: number): IconMotionFile => ({
      ...swing("body"),
      steps: [[{ part: "body", keyframes: { rotate: [0, 8, 0] }, duration }]],
    });
    expect(validateMotion(lasting(0.4), art)).toEqual([]);
    expect(validateMotion(lasting(0.9), art)).toEqual([]);
    expect(validateMotion(lasting(1.1), art).join()).toMatch(/400–900 ms/);
    expect(validateMotion(lasting(0.3), art).join()).toMatch(/400–900 ms/);
  });

  it("rejects a missing motion file", () => {
    expect(validateMotion(undefined, art).length).toBeGreaterThan(0);
  });

  it("rejects a motion moving a part the art doesn't have", () => {
    expect(validateMotion(swing("tongue"), art).join()).toMatch(/tongue/);
  });

  it("rejects a track naming a part it doesn't declare", () => {
    const motion = { ...swing("body"), steps: [[{ part: "clapper", keyframes: { rotate: [0, 8, 0] }, duration: 0.6 }]] };
    expect(validateMotion(motion as IconMotionFile, art).length).toBeGreaterThan(0);
  });

  it("rejects keyframes that don't start and end at rest", () => {
    const motion = { ...swing("body"), steps: [[{ part: "body", keyframes: { rotate: [0, 8] }, duration: 0.6 }]] };
    expect(validateMotion(motion as IconMotionFile, art).length).toBeGreaterThan(0);
  });

  it("rejects an intensity range that leaves out 1", () => {
    expect(validateMotion({ ...swing("body"), intensity: { min: 1.2, max: 2 } }, art).length).toBeGreaterThan(0);
  });

  it("rejects a Loop dial on a motion that isn't seamless", () => {
    expect(validateMotion({ ...swing("body"), seamless: false }, art).join()).toMatch(/loop/i);
  });

  it("rejects an Intensity dial without an intensity range", () => {
    expect(validateMotion({ ...swing("body"), intensity: undefined }, art).join()).toMatch(/intensity/i);
  });

  it("rejects defaults outside the icon config", () => {
    const motion = { ...swing("body"), defaults: { duration: 9, mode: "normal" } };
    expect(validateMotion(motion as unknown as IconMotionFile, art).length).toBe(2);
  });

  it("accepts an infinite Loop default only on an icon with the Loop dial", () => {
    expect(validateMotion({ ...swing("body"), defaults: { loop: "infinite" } }, art)).toEqual([]);
    const fixed = { ...swing("body"), dials: { intensity: true, loop: false }, defaults: { loop: "infinite" as const } };
    expect(validateMotion(fixed, art).join()).toMatch(/Loop dial/);
    const bad = { ...swing("body"), defaults: { loop: "forever" } };
    expect(validateMotion(bad as unknown as IconMotionFile, art).join()).toMatch(/infinite/);
  });

  it("checks the new defaults: a counted Loop, delays, easing within the safe overshoot, absolute stroke", () => {
    const ok = { loop: 3, delay: 0.2, repeatDelay: 1, easing: "authored", absoluteStrokeWidth: true } as const;
    expect(validateMotion({ ...swing("body"), defaults: ok }, art)).toEqual([]);
    const bad = { loop: 11, delay: 9, repeatDelay: -1, easing: { type: "spring", bounce: 1 }, absoluteStrokeWidth: "yes" };
    const errors = validateMotion({ ...swing("body"), defaults: bad } as unknown as IconMotionFile, art).join("\n");
    for (const key of ["loop", "delay", "repeatDelay", "easing", "absoluteStrokeWidth"]) expect(errors).toContain(`defaults.${key}`);
    const once = { ...swing("body"), dials: { intensity: true, loop: false }, defaults: { repeatDelay: 1 } };
    expect(validateMotion(once, art).join()).toMatch(/repeatDelay needs the Loop dial/);
  });

  it("measures how far a custom easing may overshoot, and reads it into the motion", () => {
    const icon = readIcon({ name: "bell", svg: bellSvg, metadata: bellJson, motion: bellMotion });
    expect(icon.motion.overshoot).toBeGreaterThan(0);
    expect(icon.motion.overshoot).toBeLessThan(1);
    // Only the measured value may be written, never a made-up one.
    expect(validateMotion({ ...bellMotion, overshoot: icon.motion.overshoot }, icon.art)).toEqual([]);
    expect(validateMotion({ ...bellMotion, overshoot: 1 }, icon.art).join()).toMatch(/overshoot is measured/);
  });

  it("rejects a part that swings out of the 24×24 box at its highest intensity", () => {
    const motion = { ...swing("body"), intensity: { min: 0.5, max: 3 } };
    expect(validateMotion(motion, art).join()).toMatch(/box/);
  });

  it("checks the box with a track's fixed keys as designed, the way they play", () => {
    // A slide of 3 stays inside the box; scaled by 2 it would carry the bell out.
    const slide = (fixed?: "x"[]): IconMotionFile => ({
      ...swing("body"),
      steps: [[{ part: "body", keyframes: { x: [0, 3, 0], y: [0, -0.5, 0] }, fixed, duration: 0.6 }]],
      intensity: { min: 0.5, max: 2 },
    });
    expect(validateMotion(slide(), art).join()).toMatch(/box/);
    expect(validateMotion(slide(["x"]), art)).toEqual([]);
  });
});
