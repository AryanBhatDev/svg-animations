import { describe, expect, it } from "vitest";
import { type AnimatedIconConfig, defaultConfig } from "@/lib/config";
import { installCommand, installCommands, registryItemUrl } from "@/lib/registry";

const looping: AnimatedIconConfig = { ...defaultConfig, trigger: "loop" };

describe("install command", () => {
  it("points the shadcn CLI at the icon's registry item, with no query for the default config", () => {
    expect(installCommand({ name: "bell", config: defaultConfig, siteUrl: "https://quiver.example" })).toBe(
      "npx shadcn@latest add https://quiver.example/r/bell.json",
    );
  });

  it("carries the config as the share-link query and quotes the URL for the shell", () => {
    expect(installCommand({ name: "bell", config: looping, siteUrl: "https://quiver.example" })).toBe(
      `npx shadcn@latest add "https://quiver.example/r/bell.json?trigger=loop"`,
    );
  });

  it("has an equivalent per package manager", () => {
    expect(installCommands({ name: "bell", config: defaultConfig, siteUrl: "https://quiver.example" })).toEqual({
      npm: "npx shadcn@latest add https://quiver.example/r/bell.json",
      pnpm: "pnpm dlx shadcn@latest add https://quiver.example/r/bell.json",
      yarn: "yarn dlx shadcn@latest add https://quiver.example/r/bell.json",
      bun: "bunx --bun shadcn@latest add https://quiver.example/r/bell.json",
    });
  });

  it("ignores a trailing slash on the site URL and falls back to localhost", () => {
    expect(registryItemUrl({ name: "bell", config: looping, siteUrl: "https://quiver.example/" })).toBe(
      "https://quiver.example/r/bell.json?trigger=loop",
    );
    expect(registryItemUrl({ name: "bell", config: defaultConfig })).toBe("http://localhost:3000/r/bell.json");
  });
});
