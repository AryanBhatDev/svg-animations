import { describe, expect, it } from "vitest";
import { getIcon } from "@/lib/catalog";
import { iconJsonLd, websiteJsonLd } from "@/lib/seo";

describe("structured data", () => {
  it("names Quiver at the same origin as the site it publishes, in every environment", () => {
    const site = websiteJsonLd();
    expect(site.publisher.url).toBe(site.url);
    const icon = iconJsonLd(getIcon("bell")!);
    expect(icon.creator.url).toBe(icon.isPartOf.url);
  });
});
