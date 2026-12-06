import { describe, expect, it } from "vitest";
import { getAllIcons, getIcon } from "@/lib/catalog";
import { createIconSearch, type SearchableIcon } from "@/lib/icon-search";

const icon = (name: string, terms: Partial<SearchableIcon> = {}): SearchableIcon => ({
  name,
  tags: [],
  aliases: [],
  categories: [],
  ...terms,
});

// The real bell, beside inline fixtures that exercise the ranking.
const bell = getIcon("bell")!;
const icons: SearchableIcon[] = [
  icon("alarm-clock", { tags: ["time", "morning"], categories: ["Time"] }),
  icon("alarm-clock-check", { aliases: ["alarm-check"], tags: ["done"], categories: ["Time"] }),
  bell,
  icon("bell-ring", { tags: ["notification"], categories: ["Communication"] }),
  icon("check", { tags: ["done", "tick"], categories: ["Interface"] }),
  icon("check-check", { tags: ["read"], categories: ["Interface"] }),
  icon("timer", { tags: ["stopwatch"], categories: ["Time"] }),
];

const search = createIconSearch(icons);
const names = (query: string, category?: string) => search({ query, category }).map((i) => i.name);

describe("icon search", () => {
  it("finds icons by name", () => {
    expect(names("bell")).toEqual(["bell", "bell-ring"]);
    expect(names("bell")).not.toContain("timer");
  });

  it("finds icons by tag", () => {
    // bell is tagged "reminder"; its name doesn't contain the word.
    expect(names("reminder")).toEqual(["bell"]);
  });

  it("finds icons by alias", () => {
    expect(names("alarm-check")).toEqual(["alarm-clock-check"]);
    // bell's alias "notifications" is an exact match, ahead of tag matches.
    expect(names("notifications")).toEqual(["bell"]);
  });

  it("puts the exact name first, then names starting with the query", () => {
    const results = names("check");
    expect(results[0]).toBe("check");
    expect(results.indexOf("check-check")).toBeLessThan(results.indexOf("alarm-clock-check"));
  });

  it("ranks name matches above tag-only matches", () => {
    const results = names("time");
    expect(results).toEqual(["timer", "alarm-clock"]);
  });

  it("returns every icon in input order for an empty query", () => {
    expect(names("")).toEqual(icons.map((i) => i.name));
  });

  it("filters by category", () => {
    expect(names("", "Time")).toEqual(["alarm-clock", "alarm-clock-check", "timer"]);
    expect(names("", "Communication")).toEqual(["bell", "bell-ring"]);
  });

  it("combines a query with a category", () => {
    expect(names("bell", "Interface")).toEqual(["bell"]);
    expect(names("bell", "Time")).toEqual([]);
  });

  it("finds nothing for an unknown word", () => {
    expect(names("zzzz-not-an-icon")).toEqual([]);
  });

  it("ignores case and surrounding space", () => {
    expect(names("  BeLL ")).toEqual(names("bell"));
  });

  it("searches the real catalog", () => {
    expect(createIconSearch(getAllIcons())({ query: "notification" }).map((i) => i.name)).toContain("bell");
  });
});
