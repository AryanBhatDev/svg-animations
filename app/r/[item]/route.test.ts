import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";
import { GET } from "./route";
import { GET as getIndex } from "../registry.json/route";
import { site } from "@/lib/site";

const get = (path: string, item: string) =>
  GET(new NextRequest(`http://localhost:3000${path}`), { params: Promise.resolve({ item }) });

describe("GET /r/<icon>.json", () => {
  it("serves the icon's registry item for the query's config", async () => {
    const response = await get("/r/bell.json?trigger=mount", "bell.json");
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toContain("application/json");
    const item = await response.json();
    expect(item.name).toBe("bell");
    expect(item.title).toBe("BellIcon");
    expect(item.files[0].content).toContain('trigger: "mount"');
    expect(item.files[0].content).toContain("export const BellIcon = forwardRef");
  });

  it("keeps a tuned install (query params) out of shared caches, which may key on the pathname alone", async () => {
    const response = await get("/r/bell.json?trigger=mount", "bell.json");
    const cache = response.headers.get("cache-control") ?? "";
    expect(cache).toContain("private");
    expect(cache).not.toMatch(/s-maxage|public/);
    expect(response.headers.get("access-control-allow-origin")).toBe("*");
  });

  it("is public and cacheable by a CDN for the default config (no query)", async () => {
    const response = await get("/r/bell.json", "bell.json");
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
    const cache = response.headers.get("cache-control") ?? "";
    expect(cache).toContain("public");
    expect(cache).toMatch(/s-maxage=\d+/);
    expect(response.headers.get("access-control-allow-origin")).toBe("*");
    const index = await response.json();
    expect(index).toMatchObject({ name: "quiver", homepage: site.url });
    expect(index.items.map((item: { name: string }) => item.name)).toContain("bell");
  });
});
