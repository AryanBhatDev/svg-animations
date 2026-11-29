import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";
import { GET } from "./route";
import { GET as getIndex } from "../registry.json/route";

const get = (path: string, item: string) =>
  GET(new NextRequest(`http://localhost:3000${path}`), { params: Promise.resolve({ item }) });

describe("GET /r/<icon>.json", () => {
  it("serves the icon's registry item for the query's config", async () => {
    const response = await get("/r/bell.json?trigger=loop", "bell.json");
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toContain("application/json");
    const item = await response.json();
    expect(item.name).toBe("bell");
    expect(item.files[0].content).toContain('trigger: "loop"');
  });

  it("is public and cacheable by a CDN", async () => {
    const response = await get("/r/bell-ring.json", "bell-ring.json");
    const cache = response.headers.get("cache-control") ?? "";
    expect(cache).toContain("public");
    expect(cache).toMatch(/s-maxage=\d+/);
    expect(response.headers.get("access-control-allow-origin")).toBe("*");
  });

  it("is a 404 for an unknown icon or a path without .json, and the 404 is not cached long", async () => {
    const missing = await get("/r/not-an-icon.json", "not-an-icon.json");
    expect(missing.status).toBe(404);
    expect(missing.headers.get("cache-control") ?? "").not.toMatch(/s-maxage/);
    expect((await get("/r/bell", "bell")).status).toBe(404);
  });
});

describe("GET /r/registry.json", () => {
  it("serves Quiver's registry index as public, cacheable JSON", async () => {
    const response = getIndex();
    expect(response.headers.get("content-type")).toContain("application/json");
    expect(response.headers.get("cache-control") ?? "").toContain("public");
    expect(response.headers.get("access-control-allow-origin")).toBe("*");
    const index = await response.json();
    expect(index).toMatchObject({ name: "quiver", homepage: "https://quiver-svg.com" });
    expect(index.items.some((item: { name: string }) => item.name === "sparkles")).toBe(true);
  });
});
