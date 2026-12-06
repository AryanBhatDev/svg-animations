import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { ANIMATED_SITE_ICONS, INTERFACE_SITE_ICONS } from "@/lib/site-icon-names";
import { ICON_SOURCES } from "./sources.generated";
import { SITE_ICON_SOURCES } from "./site-sources.generated";

describe("SITE_ICON_SOURCES", () => {
  it("holds exactly the icons the site's chrome draws, as the catalog has them", () => {
    const names = [...new Set([...INTERFACE_SITE_ICONS, ...ANIMATED_SITE_ICONS])].sort();
    expect(SITE_ICON_SOURCES.map((s) => s.name).sort()).toEqual(names);
    for (const source of SITE_ICON_SOURCES) {
      expect(source).toEqual(ICON_SOURCES.find((s) => s.name === source.name));
    }
  });

  it("is what the site's icons read, so every page's client bundle skips the full catalog", () => {
    const code = readFileSync(join(__dirname, "../site-icons.ts"), "utf8");
    expect(code).not.toMatch(/icons\/sources\.generated"/);
    expect(code).toMatch(/site-sources\.generated"/);
  });
});
