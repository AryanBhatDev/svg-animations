import { describe, expect, it } from "vitest";
import { getAllIcons, getCategories, getIcon } from "@/lib/catalog";
import { featuredIconNames } from "@/lib/catalog/featured";

describe("featured icons", () => {
  it("names only icons in the catalog, once each", () => {
    for (const name of featuredIconNames) expect(getIcon(name), name).toBeDefined();
    expect(new Set(featuredIconNames).size).toBe(featuredIconNames.length);
  });
});

describe("icon catalog categories", () => {
  it("lists Lucide's categories by title", () => {
    const categories = getCategories();
    expect(categories).toContainEqual({ id: "notifications", title: "Notifications" });
    expect(categories).toContainEqual({ id: "account", title: "Accounts & access" });
    expect(categories.length).toBeGreaterThan(30);
  });

  it("gives an icon the categories from its Lucide metadata", () => {
    expect(getIcon("bell")?.categories).toEqual(["account", "notifications"]);
  });

  it("resolves categories an icon inherits from the icon it extends", () => {
    // alarm-clock-check's metadata says `$extends:alarm-clock`.
    expect(getIcon("alarm-clock-check")?.categories).toEqual(getIcon("alarm-clock")?.categories);
    expect(getIcon("alarm-clock-check")?.categories).toContain("time");
  });

  it("puts every icon in at least one known category", () => {
    const known = new Set(getCategories().map((category) => category.id));
    for (const icon of getAllIcons()) {
      expect(icon.categories.length, icon.name).toBeGreaterThan(0);
      for (const id of icon.categories) expect(known.has(id), `${icon.name}: ${id}`).toBe(true);
    }
  });
});
