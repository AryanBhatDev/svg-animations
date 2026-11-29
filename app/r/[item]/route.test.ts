import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";
import { GET } from "./route";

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

  it("is a 404 for an unknown icon or a path without .json", async () => {
    expect((await get("/r/not-an-icon.json", "not-an-icon.json")).status).toBe(404);
    expect((await get("/r/bell", "bell")).status).toBe(404);
  });
});
