import { describe, expect, it, vi } from "vitest";

// cacheLife() needs Next's Cache Components runtime; outside it, it's a no-op here.
vi.mock("next/cache", () => ({ cacheLife: () => {} }));
import manifest from "./manifest";
import { GET as llms } from "./llms.txt/route";
import robots, { NAMED_CRAWLERS } from "./robots";
import sitemap from "./sitemap";

// SITE_URL falls back to http://localhost:3000 when NEXT_PUBLIC_SITE_URL is unset (as in tests).
const ORIGIN = "http://localhost:3000";

describe("robots.txt", () => {
  it("allows everything but the dev contact sheet and the install API, and points to the sitemap", () => {
    const { rules, sitemap: map } = robots();
    const access = { allow: "/", disallow: ["/dev/", "/api/"] };
    expect(rules).toEqual([
      { userAgent: "*", ...access },
      { userAgent: NAMED_CRAWLERS, ...access },
    ]);
    expect(map).toBe(`${ORIGIN}/sitemap.xml`);
  });
});

describe("llms.txt", () => {
  it("opens with the site's name and summary and links the docs and every icon", async () => {
    const res = llms();
    expect(res.headers.get("content-type")).toBe("text/plain; charset=utf-8");
    const text = await res.text();
    expect(text).toMatch(/^# Quiver\n\n> /);
    expect(text).toContain(`${ORIGIN}/docs`);
    expect(text.match(/\/icons\/[a-z0-9-]+\)/g)).toHaveLength(304);
  });
});

describe("sitemap.xml", async () => {
  const entries = await sitemap();
  const byUrl = new Map(entries.map((entry) => [entry.url, entry]));

  it("lists the three top pages and every icon page", () => {
    expect(entries).toHaveLength(307);
    for (const path of ["", "/icons", "/docs", "/icons/bell", "/icons/accessibility"]) {
      expect(byUrl.has(`${ORIGIN}${path}`), path).toBe(true);
    }
  });

  it("never lists the dev contact sheet or a tuned link", () => {
    expect(entries.some(({ url }) => url.includes("/dev/") || url.includes("?"))).toBe(false);
  });

  it("ranks the landing page first, the browser and docs next, icons after", () => {
    expect(byUrl.get(ORIGIN)?.priority).toBe(1);
    expect(byUrl.get(`${ORIGIN}/icons`)?.priority).toBe(0.9);
    expect(byUrl.get(`${ORIGIN}/docs`)?.priority).toBe(0.7);
    expect(byUrl.get(`${ORIGIN}/icons/bell`)?.priority).toBe(0.6);
  });

  it("dates every entry", () => {
    expect(entries.every(({ lastModified }) => lastModified instanceof Date && !isNaN(lastModified.getTime()))).toBe(true);
  });
});

describe("manifest.webmanifest", () => {
  const m = manifest();

  it("names the app and opens standalone at the landing page", () => {
    expect(m).toMatchObject({ name: "Quiver", short_name: "Quiver", start_url: "/", display: "standalone" });
  });

  it("uses the dark theme's colours", () => {
    expect(m.background_color).toBe("#0a0a0b");
    expect(m.theme_color).toBe("#0a0a0b");
  });

  it("offers the scalable icon and the touch icon", () => {
    expect(m.icons).toEqual([
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml" },
      { src: "/apple-icon.png", sizes: "180x180", type: "image/png" },
    ]);
  });
});
