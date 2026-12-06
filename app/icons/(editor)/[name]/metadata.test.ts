import { describe, expect, it } from "vitest";
import { getAllIcons } from "@/lib/catalog";
import { generateMetadata } from "./page";

const metadataFor = (name: string) =>
  generateMetadata({ params: Promise.resolve({ name }) } as PageProps<"/icons/[name]">);

describe("an icon page's metadata", () => {
  it("titles the page with the icon's own title", async () => {
    const metadata = await metadataFor("accessibility");
    expect(metadata.title).toBe("Accessibility animated icon");
  });

  it("describes the icon by its motion line and tags", async () => {
    const { description } = await metadataFor("accessibility");
    expect(description).toContain("Accessibility, an animated React icon: the figure opens its arms.");
    expect(description).toContain("a11y");
    expect(description!.length).toBeLessThanOrEqual(200);
  });

  it("points the canonical at the bare icon URL, so tuned links aren't duplicates", async () => {
    const metadata = await metadataFor("bell");
    expect(metadata.alternates?.canonical).toBe("/icons/bell");
    expect(metadata.openGraph?.url).toBe("/icons/bell");
  });

  it("keeps the site's Open Graph name and Twitter card", async () => {
    const metadata = await metadataFor("bell");
    expect(metadata.openGraph).toMatchObject({ siteName: "Quiver", title: "Bell animated icon" });
    expect(metadata.twitter).toMatchObject({ card: "summary_large_image", title: "Bell animated icon" });
  });

  it("lists the icon's tags as keywords", async () => {
    const { keywords } = await metadataFor("accessibility");
    expect(keywords).toEqual(expect.arrayContaining(["accessibility", "a11y", "inclusive", "animated icon"]));
  });

  it("keeps every icon's description to a search snippet's length", async () => {
    for (const { name } of getAllIcons()) {
      const { description } = await metadataFor(name);
      expect(description!.length, name).toBeLessThanOrEqual(200);
    }
  });

  it("is empty for an unknown icon", async () => {
    expect(await metadataFor("no-such-icon")).toEqual({});
  });
});
