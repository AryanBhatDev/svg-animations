import { describe, expect, it } from "vitest";
import { getAllIcons } from "@/lib/catalog";
import { createIconSearch } from "@/lib/icon-search";

const search = createIconSearch(getAllIcons());
const names = (query: string, category?: string) =>
  search({ query, category }).map((icon) => icon.name);

describe("icon search", () => {
  it("finds icons by name", () => {
    expect(names("bell")).toContain("bell");
    expect(names("bell")).toContain("bell-ring");
    expect(names("bell")).not.toContain("house");
  });

  it("finds icons by tag", () => {
    // bell is tagged "notification"; its name doesn't contain the word.
    expect(names("notification")).toContain("bell");
  });

  it("finds icons by alias", () => {
    // "alarm-check" is an old name of alarm-clock-check.
    expect(names("alarm-check")).toEqual(["alarm-clock-check"]);
  });

  it("puts the exact name first, then names starting with the query", () => {
    const results = names("check");
    expect(results[0]).toBe("check");
    expect(results.indexOf("check-check")).toBeLessThan(results.indexOf("alarm-clock-check"));
  });

  it("ranks name matches above tag-only matches", () => {
    // alarm-clock is only tagged "time"; timer has it in its name.
    const results = names("time");
    expect(results).toContain("alarm-clock");
    expect(results.indexOf("timer")).toBeLessThan(results.indexOf("alarm-clock"));
  });

  it("returns every icon in name order for an empty query", () => {
    const all = names("");
    expect(all).toHaveLength(getAllIcons().length);
    expect(all.slice(0, 2)).toEqual(["a-arrow-down", "a-arrow-up"]);
  });

  it("filters by category", () => {
    const animals = names("", "animals");
    expect(animals).toContain("cat");
    expect(animals).not.toContain("bell");
  });

  it("combines a query with a category", () => {
    expect(names("bell", "notifications")).toContain("bell");
    expect(names("bell", "animals")).toEqual([]);
  });

  it("finds nothing for an unknown word", () => {
    expect(names("zzzz-not-an-icon")).toEqual([]);
  });

  it("ignores case and surrounding space", () => {
    expect(names("  BeLL ")).toEqual(names("bell"));
  });
});
