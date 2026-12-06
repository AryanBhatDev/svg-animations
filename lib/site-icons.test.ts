import { describe, expect, it } from "vitest";
import type { ArtNode } from "@/lib/engine";
import { shapePoints } from "@/lib/icons/geometry";
import { place, posesOf, shapesByPart } from "@/lib/icons/outline";
import { getIcon } from "@/lib/catalog";
import { validateArt, validateMotion } from "@/lib/icons/source";
import { INTERFACE_ICONS, SITE_ICONS } from "./site-icons";

/** The art as an icon file, so the library's own format check reads it. */
function toSvg(art: ArtNode[]): string {
  const node = ([tag, attrs, children]: ArtNode): string => {
    const attributes = Object.entries(attrs)
      .map(([key, value]) => ` ${key}="${value}"`)
      .join("");
    return children ? `<${tag}${attributes}>${children.map(node).join("")}</${tag}>` : `<${tag}${attributes} />`;
  };
  return (
    '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" ' +
    'stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">' +
    art.map(node).join("") +
    "</svg>"
  );
}

const round = ([x, y]: [number, number]) => `${x.toFixed(2)},${y.toFixed(2)}`;

describe("interface icons", () => {
  it("are the thirteen still icons the site's chrome uses", () => {
    expect(Object.keys(INTERFACE_ICONS).sort()).toEqual(
      [
        "arrow-up-right",
        "chevron-down",
        "copy",
        "file-code",
        "layout-grid",
        "list",
        "pause",
        "play",
        "rotate-ccw",
        "search",
        "search-x",
        "undo",
        "x",
      ].sort(),
    );
  });

  it.each(Object.entries(INTERFACE_ICONS))("%s is the library icon's static art, so no concept is drawn twice", (name, art) => {
    expect(art).toEqual(getIcon(name)!.art);
  });

  it.each(Object.entries(INTERFACE_ICONS))("%s is drawn in the library's format, inside the padding", (_, art) => {
    expect(validateArt(toSvg(art))).toEqual([]);
  });
});

describe("theme toggle icons", () => {
  it.each(Object.entries(SITE_ICONS))("%s is library-format art with a valid motion", (_, icon) => {
    expect(validateArt(toSvg(icon.art))).toEqual([]);
    expect(validateMotion({ ...icon.motion, dials: { intensity: false, loop: false } }, icon.art)).toEqual([]);
  });

  it.each(Object.entries(SITE_ICONS))("%s plays only when the visitor acts", (_, icon) => {
    expect(icon.config.trigger).toBe("manual");
    expect(icon.config.loop).toBe(false);
  });

  it("the sun's rays turn while its disc holds, and land where a ray was", () => {
    const { art, motion } = SITE_ICONS.sun;
    const tracks = motion.steps.flat();
    expect(tracks.map((t) => t.part)).toEqual(["rays"]);
    // The disc is stage: not inside the moving part.
    expect(art.some(([tag]) => tag === "circle")).toBe(true);
    const rays = shapesByPart(art).rays.flatMap(shapePoints);
    const pivot = motion.parts.rays.pivot ?? [12, 12];
    const poses = posesOf(tracks[0], 1);
    const end = poses.at(-1)!;
    expect(Math.abs(end.rotate)).toBeGreaterThan(1);
    // The turned rays cover exactly the static rays' points.
    const turned = new Set(rays.map((p) => round(place(p, pivot, end))));
    expect(turned).toEqual(new Set(rays.map(round)));
  });

  it("the moon rocks once and settles at rest", () => {
    const { motion } = SITE_ICONS.moon;
    const poses = motion.steps.flat().flatMap((track) => posesOf(track, 1));
    const angles = poses.map((p) => p.rotate);
    expect(Math.max(...angles.map(Math.abs))).toBeGreaterThan(8);
    expect(Math.max(...angles.map(Math.abs))).toBeLessThan(25);
    expect(poses.at(-1)).toEqual({ x: 0, y: 0, scaleX: 1, scaleY: 1, rotate: 0 });
  });
});

describe("the theme toggle, the arrow link's arrow and the copy button's check", () => {
  it.each(["sun", "moon", "arrow-right", "check"] as const)("%s is the library icon, art and motion, on the Engine", (name) => {
    const library = getIcon(name)!;
    expect(SITE_ICONS[name].art).toEqual(library.art);
    expect(SITE_ICONS[name].motion).toEqual(library.motion);
  });

  it.each(["arrow-right", "check"] as const)("%s plays once, only when the site plays it", (name) => {
    expect(SITE_ICONS[name].config).toMatchObject({ trigger: "manual", loop: false });
  });

  it("they are no longer still interface icons", () => {
    expect(Object.keys(INTERFACE_ICONS)).not.toContain("arrow-right");
    expect(Object.keys(INTERFACE_ICONS)).not.toContain("check");
  });
});
