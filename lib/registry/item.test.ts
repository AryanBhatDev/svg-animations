import { describe, expect, it } from "vitest";
import { getAllIcons, getIcon } from "@/lib/catalog";
import { generateComponent } from "@/lib/engine";
import { registryIndex, registryItem } from "@/lib/registry/item";
import { compileComponent } from "@/test/compile-component";
import { typecheck } from "@/test/typecheck";

const bell = getIcon("bell")!;
const generate = (config = bell.defaults) =>
  generateComponent({ name: "bell", art: bell.art, motion: bell.motion, config });

// Type-checking a whole generated file takes 2–3 s on an idle machine; leave room under load.
describe("registry item", { timeout: 20_000 }, () => {
  it("is a shadcn registry:component holding the icon's generated TypeScript component", async () => {
    const item = await registryItem("bell", new URLSearchParams("trigger=mount&loop=1&color=10B981"));
    expect(item).toEqual({
      $schema: "https://ui.shadcn.com/schema/registry-item.json",
      name: "bell",
      type: "registry:component",
      title: "BellIcon",
      description: "Bell: an animated icon from Quiver.",
      dependencies: ["motion"],
      files: [
        {
          path: "components/icons/bell.tsx",
          type: "registry:component",
          target: "@components/icons/bell.tsx",
          content: await generate({ ...bell.defaults, trigger: "mount", loop: true, color: "#10b981" }),
        },
      ],
    });
  });

  it("carries an infinite Loop into the file's config, which type-checks", async () => {
    const content = (await registryItem("bell", new URLSearchParams("loop=infinite")))!.files[0].content!;
    expect(content).toBe(await generate({ ...bell.defaults, loop: "infinite" }));
    expect(content).toContain('loop: "infinite"');
    expect(typecheck(content)).toEqual([]);
  });

  it("holds the icon at its defaults when there are no params, and the file type-checks and compiles", async () => {
    const content = (await registryItem("bell", new URLSearchParams()))!.files[0].content!;
    expect(content).toBe(await generate());
    expect(typecheck(content)).toEqual([]);
    expect(compileComponent(content).exports.BellIcon).toBeDefined();
  });

  it("clamps a tuned link's values to the icon's ranges", async () => {
    const content = (await registryItem("bell", new URLSearchParams("duration=9&intensity=9")))!.files[0].content!;
    expect(content).toBe(await generate({ ...bell.defaults, duration: 1.72, intensity: 1.5 }));
  });

  it("carries a tuned link's easing, delays and stroke into the file's config, which type-checks", async () => {
    const query = "ease=spring:0.2&delay=0.3&repeatDelay=1&absolute=1&loop=3";
    const content = (await registryItem("bell", new URLSearchParams(query)))!.files[0].content!;
    expect(content).toContain('easing: {\n    type: "spring",\n    bounce: 0.2,\n  },');
    expect(content).toMatch(/delay: 0.3,\n  repeatDelay: 1,/);
    expect(content).toContain("absoluteStrokeWidth: true,");
    expect(content).toContain("loop: 3,");
    expect(typecheck(content)).toEqual([]);
  });

  it("does not exist for an unknown icon", async () => {
    expect(await registryItem("not-an-icon", new URLSearchParams())).toBeUndefined();
  });
});

describe("registry index", () => {
  it("lists every icon of the catalog as a default-config item, without file contents", () => {
    const index = registryIndex();
    expect(index.items.map((item) => item.name)).toEqual(getAllIcons().map((icon) => icon.name));
    expect(index.items.find((item) => item.name === "bell")).toEqual({
      name: "bell",
      type: "registry:component",
      title: "BellIcon",
      description: "Bell: an animated icon from Quiver.",
      dependencies: ["motion"],
      files: [{ path: "components/icons/bell.tsx", type: "registry:component", target: "@components/icons/bell.tsx" }],
    });
  });
});
