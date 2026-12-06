import { describe, expect, it } from "vitest";
import { BASE_CONFIG, type IconConfig } from "@/lib/config";
import {
  addCommand,
  componentsJsonRegistries,
  dependencyInstallCommands,
  installCommand,
  installCommands,
  installsByName,
  namespaceCommand,
  namespaceCommands,
  registryItemUrl,
  registryTemplate,
} from "@/lib/registry";

/** An icon's defaults (it plays on mount), and the same icon tuned to play on hover. */
const bell: IconConfig = { ...BASE_CONFIG, duration: 0.86 };
const onHover: IconConfig = { ...bell, trigger: "hover" };
const site = "https://quiver-svg.com";

describe("namespace setup", () => {
  it("registers @quiver-svg with a {name} URL template on the site", () => {
    expect(registryTemplate(site)).toBe("https://quiver-svg.com/r/{name}.json");
    expect(registryTemplate("http://localhost:3125/")).toBe("http://localhost:3125/r/{name}.json");
  });

  it("is one `shadcn registry add` command, per package manager", () => {
    expect(namespaceCommand(site)).toBe(
      "npx shadcn@latest registry add @quiver-svg=https://quiver-svg.com/r/{name}.json",
    );
    expect(namespaceCommands(site)).toEqual({
      npm: "npx shadcn@latest registry add @quiver-svg=https://quiver-svg.com/r/{name}.json",
      pnpm: "pnpm dlx shadcn@latest registry add @quiver-svg=https://quiver-svg.com/r/{name}.json",
      yarn: "yarn dlx shadcn@latest registry add @quiver-svg=https://quiver-svg.com/r/{name}.json",
      bun: "bunx --bun shadcn@latest registry add @quiver-svg=https://quiver-svg.com/r/{name}.json",
    });
  });

  it("has an equivalent components.json registries entry", () => {
    expect(JSON.parse(componentsJsonRegistries(site))).toEqual({
      registries: { "@quiver-svg": "https://quiver-svg.com/r/{name}.json" },
    });
  });
});

describe("install command", () => {
  it("installs the icon's defaults (untuned) by name through the namespace", () => {
    expect(installsByName(bell, { defaults: bell })).toBe(true);
    expect(installCommand({ name: "bell", config: bell, defaults: bell, siteUrl: site })).toBe(
      "npx shadcn@latest add @quiver-svg/bell",
    );
  });

  it("installs a tuned config from its direct URL, quoted for the shell", () => {
    expect(installsByName(onHover, { defaults: bell })).toBe(false);
    expect(installCommand({ name: "bell", config: onHover, defaults: bell, siteUrl: site })).toBe(
      `npx shadcn@latest add "https://quiver-svg.com/r/bell.json?trigger=hover"`,
    );
  });

  it("has an equivalent per package manager", () => {
    expect(installCommands({ name: "bell", config: bell, defaults: bell, siteUrl: site })).toEqual({
      npm: "npx shadcn@latest add @quiver-svg/bell",
      pnpm: "pnpm dlx shadcn@latest add @quiver-svg/bell",
      yarn: "yarn dlx shadcn@latest add @quiver-svg/bell",
      bun: "bunx --bun shadcn@latest add @quiver-svg/bell",
    });
    expect(installCommand({ name: "bell", config: onHover, defaults: bell, siteUrl: site }, "pnpm")).toBe(
      `pnpm dlx shadcn@latest add "https://quiver-svg.com/r/bell.json?trigger=hover"`,
    );
  });

  it("adds several icons in one command", () => {
    expect(addCommand(["bell", "heart"])).toBe(
      "npx shadcn@latest add @quiver-svg/bell @quiver-svg/heart",
    );
    expect(addCommand(["bell", "heart"], "bun")).toBe(
      "bunx --bun shadcn@latest add @quiver-svg/bell @quiver-svg/heart",
    );
  });
});

describe("registry item URL", () => {
  it("carries the share-link query, ignores a trailing slash and falls back to localhost", () => {
    expect(registryItemUrl({ name: "bell", config: onHover, defaults: bell, siteUrl: "https://quiver-svg.com/" })).toBe(
      "https://quiver-svg.com/r/bell.json?trigger=hover",
    );
    expect(registryItemUrl({ name: "bell", config: bell, defaults: bell })).toBe("http://localhost:3000/r/bell.json");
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
