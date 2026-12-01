import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { CATEGORIES } from "@/lib/icons/source";
import inventory from "./icons.json";

type Entry = {
  name: string;
  title: string;
  categories: string[];
  tags: string[];
  aliases: string[];
  motion: string;
  batch: number;
  status: "done" | "planned";
};

const icons = inventory.icons as Entry[];
const KEBAB = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const MAX_BATCH = 30;

function duplicates(values: string[]) {
  const seen = new Set<string>();
  return values.filter((v) => (seen.has(v) ? true : (seen.add(v), false)));
}

describe("icon inventory", () => {
  it("has exactly 300 icons", () => {
    expect(icons).toHaveLength(300);
  });

  it("gives every icon every field", () => {
    for (const icon of icons) {
      expect(icon.name, JSON.stringify(icon)).toMatch(KEBAB);
      expect(icon.title.trim(), icon.name).not.toBe("");
      expect(icon.motion.trim(), icon.name).not.toBe("");
      expect(icon.categories.length, icon.name).toBeGreaterThan(0);
      expect(icon.tags.length, icon.name).toBeGreaterThan(0);
      expect(Array.isArray(icon.aliases), icon.name).toBe(true);
      expect(Number.isInteger(icon.batch), icon.name).toBe(true);
      expect(["done", "planned"], icon.name).toContain(icon.status);
      for (const word of [...icon.tags, ...icon.aliases]) {
        expect(word.trim(), icon.name).not.toBe("");
      }
    }
  });

  it("has no duplicate names", () => {
    expect(duplicates(icons.map((i) => i.name))).toEqual([]);
  });

  it("has no duplicate aliases and no alias that is another icon's name", () => {
    const names = new Set(icons.map((i) => i.name));
    expect(duplicates(icons.flatMap((i) => i.aliases))).toEqual([]);
    const collisions = icons.flatMap((i) => i.aliases.filter((a) => names.has(a)).map((a) => `${i.name}:${a}`));
    expect(collisions).toEqual([]);
  });

  it("uses only the fixed categories, each once per icon", () => {
    const known = new Set<string>(CATEGORIES);
    for (const icon of icons) {
      expect(icon.categories.filter((c) => !known.has(c)), icon.name).toEqual([]);
      expect(duplicates(icon.categories), icon.name).toEqual([]);
    }
  });

  it("keeps batches to about 30, in order, with batch 0 all shipped", () => {
    const sizes = new Map<number, number>();
    for (const icon of icons) sizes.set(icon.batch, (sizes.get(icon.batch) ?? 0) + 1);
    for (const [batch, size] of sizes) {
      if (batch > 0) expect(size, `batch ${batch}`).toBeLessThanOrEqual(MAX_BATCH);
    }
    const batches = icons.map((i) => i.batch);
    expect(batches).toEqual([...batches].sort((a, b) => a - b));
    // Batch 0 is the shipped slice; later batches become done as they are built
    // (which icons are done is tied to the files on disk below).
    for (const icon of icons.filter((i) => i.batch === 0)) {
      expect(icon.status, icon.name).toBe("done");
    }
  });

  it("marks exactly the icons on disk as done, with matching metadata", () => {
    const dir = path.join(__dirname, "..", "icons");
    const onDisk = fs
      .readdirSync(dir)
      .filter((f) => f.endsWith(".json"))
      .map((f) => f.slice(0, -5))
      .sort();
    const done = icons.filter((i) => i.status === "done");
    expect(done.map((i) => i.name).sort()).toEqual(onDisk);
    for (const icon of done) {
      const meta = JSON.parse(fs.readFileSync(path.join(dir, `${icon.name}.json`), "utf8"));
      expect(icon.title, icon.name).toEqual(meta.title);
      expect(icon.tags, icon.name).toEqual(meta.tags);
      expect(icon.categories, icon.name).toEqual(meta.categories);
      expect(icon.aliases, icon.name).toEqual(meta.aliases);
    }
  });
});
