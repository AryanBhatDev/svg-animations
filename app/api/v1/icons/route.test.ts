import { describe, expect, it } from "vitest";
import { getAllIcons } from "@/lib/catalog";
import { GET } from "./route";

describe("GET /api/v1/icons", () => {
  it("lists every icon of the catalog by name and title, as public, cacheable JSON", async () => {
    const response = GET();
    expect(response.headers.get("content-type")).toContain("application/json");
    const cache = response.headers.get("cache-control") ?? "";
    expect(cache).toContain("public");
    expect(cache).toMatch(/s-maxage=\d+/);
    expect(response.headers.get("access-control-allow-origin")).toBe("*");
    const body = await response.json();
    expect(Object.keys(body)).toEqual(["icons"]);
    expect(body.icons).toEqual(getAllIcons().map(({ name, title }) => ({ name, title })));
    expect(body.icons).toContainEqual({ name: "bell", title: "Bell" });
  });
});
