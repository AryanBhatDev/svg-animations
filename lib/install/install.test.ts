import { describe, expect, it } from "vitest";
import { BASE_CONFIG, type IconConfig } from "@/lib/config";
import {
  addCommand,
  dependencyInstallCommands,
  installCommand,
  installCommands,
  installsByName,
  listCommand,
  shareLink,
} from "@/lib/install";

/** An icon's defaults (it plays on mount), and the same icon tuned to play on hover. */
const bell: IconConfig = { ...BASE_CONFIG, duration: 0.86 };
const onHover: IconConfig = { ...bell, trigger: "hover" };
const site = "https://quiver-svg.com";

describe("install command", () => {
  it("installs the icon's defaults (untuned) by name", () => {
    expect(installsByName(bell, { defaults: bell })).toBe(true);
    expect(installCommand({ name: "bell", config: bell, defaults: bell, siteUrl: site })).toBe(
      "npx quiver-svg@latest add bell",
    );
  });

  it("installs a tuned config from the editor's share link, quoted for the shell", () => {
    expect(installsByName(onHover, { defaults: bell })).toBe(false);
    expect(installCommand({ name: "bell", config: onHover, defaults: bell, siteUrl: site })).toBe(
      `npx quiver-svg@latest add "https://quiver-svg.com/icons/bell?trigger=hover"`,
    );
  });

  it("has an equivalent per package manager", () => {
    expect(installCommands({ name: "bell", config: bell, defaults: bell, siteUrl: site })).toEqual({
      npm: "npx quiver-svg@latest add bell",
      pnpm: "pnpm dlx quiver-svg@latest add bell",
      yarn: "yarn dlx quiver-svg@latest add bell",
      bun: "bunx --bun quiver-svg@latest add bell",
    });
    expect(installCommand({ name: "bell", config: onHover, defaults: bell, siteUrl: site }, "pnpm")).toBe(
      `pnpm dlx quiver-svg@latest add "https://quiver-svg.com/icons/bell?trigger=hover"`,
    );
  });

  it("adds several icons in one command", () => {
    expect(addCommand(["bell", "heart"])).toBe("npx quiver-svg@latest add bell heart");
    expect(addCommand(["bell", "heart"], "bun")).toBe("bunx --bun quiver-svg@latest add bell heart");
  });

  it("lists the icons", () => {
    expect(listCommand()).toBe("npx quiver-svg@latest list");
    expect(listCommand("yarn")).toBe("yarn dlx quiver-svg@latest list");
  });
});

describe("share link", () => {
  it("is the editor's URL with the config's query, ignores a trailing slash and falls back to localhost", () => {
    expect(shareLink({ name: "bell", config: onHover, defaults: bell, siteUrl: "https://quiver-svg.com/" })).toBe(
      "https://quiver-svg.com/icons/bell?trigger=hover",
    );
    expect(shareLink({ name: "bell", config: bell, defaults: bell })).toBe("http://localhost:3000/icons/bell");
  });
});

describe("dependency install command", () => {
  it("adds a package with each package manager's own verb", () => {
    expect(dependencyInstallCommands("motion")).toEqual({
      npm: "npm i motion",
      pnpm: "pnpm add motion",
      yarn: "yarn add motion",
      bun: "bun add motion",
    });
  });
});
