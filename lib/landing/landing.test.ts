import { describe, expect, it } from "vitest";
import { getIcon } from "@/lib/catalog";
import { installCommand } from "@/lib/registry";
import { HERO_DIALS, HERO_ICONS, heroConfig, WALKTHROUGH, walkthroughConfig, WALL, wallConfig } from "./index";

describe("the icon wall", () => {
  it("shows each icon's own preset when no preset is chosen", () => {
    expect(WALL.map((tile, i) => wallConfig(tile, i, 8, "mix"))).toEqual(WALL.map((tile) => tile.config));
  });

  it("shows a mix of at least eight presets", () => {
    expect(new Set(WALL.map((tile) => tile.config.layers[0].preset)).size).toBeGreaterThanOrEqual(8);
  });

  it("plays the chosen preset on every tile, forever", () => {
    for (const [i, tile] of WALL.entries()) {
      const config = wallConfig(tile, i, 8, "rotate");
      expect(config.trigger).toBe("loop");
      expect(config.layers).toHaveLength(1);
      expect(config.layers[0].preset).toBe("rotate");
      expect(config.layers[0].repeat).toBe(Infinity);
    }
  });

  it("sweeps a chosen preset across the wall corner to corner", () => {
    const delay = (i: number, columns: number) => wallConfig(WALL[i], i, columns, "pop").layers[0].delay;
    // 8 columns: tile 1 is row 0 col 1, tile 8 is row 1 col 0, so they start together.
    expect(delay(1, 8)).toBe(delay(8, 8));
    expect(delay(0, 8)).toBeLessThan(delay(1, 8));
    expect(delay(9, 8)).toBeGreaterThan(delay(8, 8));
    // 4 columns: tile 4 is row 1 col 0, beside tile 1.
    expect(delay(4, 4)).toBe(delay(1, 4));
  });

  it("names only icons in the catalog", () => {
    for (const tile of WALL) expect(getIcon(tile.name), tile.name).toBeDefined();
  });
});

describe("the walkthrough", () => {
  const site = "https://quiver.test";

  it("starts on the default config, so its install command has no query", () => {
    const config = walkthroughConfig(WALKTHROUGH.presets[0], WALKTHROUGH.triggers[0]);
    expect(installCommand({ name: WALKTHROUGH.icons[0], config, siteUrl: site })).toBe(
      `npx shadcn@latest add https://quiver.test/r/${WALKTHROUGH.icons[0]}.json`,
    );
  });

  it("puts the tuned preset and trigger into the install command", () => {
    const config = walkthroughConfig("wiggle", "loop");
    expect(config.trigger).toBe("loop");
    expect(config.layers.map((layer) => layer.preset)).toEqual(["wiggle"]);
    const command = installCommand({ name: "rocket", config, siteUrl: site });
    expect(command).toMatch(/^npx shadcn@latest add "https:\/\/quiver\.test\/r\/rocket\.json\?.*trigger=loop/);
  });

  it("offers only icons from the catalog", () => {
    for (const name of WALKTHROUGH.icons) expect(getIcon(name), name).toBeDefined();
  });
});

describe("the hero", () => {
  it("offers icons from the catalog, each drawing on and then moving its own way", () => {
    expect(HERO_ICONS.length).toBeGreaterThanOrEqual(3);
    const seconds = new Set<string>();
    for (const icon of HERO_ICONS) {
      expect(getIcon(icon.name), icon.name).toBeDefined();
      const config = heroConfig(icon.name, HERO_DIALS);
      expect(config.layers[0].preset).toBe("draw");
      expect(config.layers[1].start).toBe("after");
      seconds.add(config.layers[1].preset);
    }
    expect(seconds.size).toBe(HERO_ICONS.length);
  });

  it("puts the dial values into the config", () => {
    const config = heroConfig(HERO_ICONS[0].name, { bounce: 0.3, duration: 0.9, strokeWidth: 1.5 });
    expect(config.style.strokeWidth).toBe(1.5);
    expect(config.layers[1].transition).toEqual({ type: "spring", bounce: 0.3, visualDuration: 0.9 });
  });
});
