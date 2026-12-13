import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";
import { getIcon } from "@/lib/catalog";
import { generateComponent } from "@/lib/engine";
import { compileComponent } from "@/test/compile-component";
import { typecheck } from "@/test/typecheck";
import { GET } from "./route";

const get = (path: string, name: string) =>
  GET(new NextRequest(`http://localhost:3000${path}`), { params: Promise.resolve({ name }) });

const bell = getIcon("bell")!;
const generate = (config = bell.defaults) =>
  generateComponent({ name: "bell", art: bell.art, motion: bell.motion, config });
const content = async (path: string) => (await (await get(path, "bell")).json()).content as string;

// Type-checking a whole generated file takes 2–3 s on an idle machine; leave room under load.
describe("GET /api/v1/icons/<name>", { timeout: 20_000 }, () => {
  it("serves the icon's generated component for the query's config, in the CLI's exact shape", async () => {
    const response = await get("/api/v1/icons/bell?trigger=mount&loop=1&color=10B981", "bell");
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toContain("application/json");
    expect(await response.json()).toEqual({
      name: "bell",
      componentName: "BellIcon",
      fileName: "bell.tsx",
      dependencies: ["motion"],
      content: await generate({ ...bell.defaults, trigger: "mount", loop: true, color: "#10b981" }),
    });
  });

  it("holds the icon at its defaults without a query, and the file type-checks and compiles", async () => {
    const file = await content("/api/v1/icons/bell");
    expect(file).toBe(await generate());
    expect(typecheck(file)).toEqual([]);
    expect(compileComponent(file).exports.BellIcon).toBeDefined();
  });

  it("carries an infinite Loop into the file's config, which type-checks", async () => {
    const file = await content("/api/v1/icons/bell?loop=infinite");
    expect(file).toBe(await generate({ ...bell.defaults, loop: "infinite" }));
    expect(typecheck(file)).toEqual([]);
  });

  it("clamps a tuned link's values to the icon's ranges", async () => {
    expect(await content("/api/v1/icons/bell?duration=9&intensity=9")).toBe(
      await generate({ ...bell.defaults, duration: 1.72, intensity: 1.5 }),
    );
  });

  it("carries a tuned link's easing, delays and stroke into the file's config, which type-checks", async () => {
    const file = await content("/api/v1/icons/bell?ease=spring:0.2&delay=0.3&repeatDelay=1&absolute=1&loop=3");
    expect(file).toContain('easing: {\n    type: "spring",\n    bounce: 0.2,\n  },');
    expect(file).toMatch(/delay: 0.3,\n  repeatDelay: 1,/);
    expect(file).toContain("absoluteStrokeWidth: true,");
    expect(file).toContain("loop: 3,");
    expect(typecheck(file)).toEqual([]);
  });

  it("keeps a tuned install (query params) out of shared caches, which may key on the pathname alone", async () => {
    const response = await get("/api/v1/icons/bell?trigger=mount", "bell");
    const cache = response.headers.get("cache-control") ?? "";
    expect(cache).toContain("private");
    expect(cache).not.toMatch(/s-maxage|public/);
    expect(response.headers.get("access-control-allow-origin")).toBe("*");
  });

  it("is public and cacheable by a CDN for the default config (no query)", async () => {
    const response = await get("/api/v1/icons/bell", "bell");
    const cache = response.headers.get("cache-control") ?? "";
    expect(cache).toContain("public");
    expect(cache).toMatch(/s-maxage=\d+/);
    expect(response.headers.get("access-control-allow-origin")).toBe("*");
  });

  it("is a 404 with an error for an unknown icon, not cached by a CDN", async () => {
    const missing = await get("/api/v1/icons/not-an-icon", "not-an-icon");
    expect(missing.status).toBe(404);
    expect(missing.headers.get("cache-control") ?? "").not.toMatch(/s-maxage|public/);
    expect(missing.headers.get("access-control-allow-origin")).toBe("*");
    expect(await missing.json()).toEqual({ error: expect.stringContaining("not-an-icon") });
  });
});
