import { expect, test } from "@playwright/test";

// What crawlers and link previews fetch: the metadata files answer with the
// right type, and an icon page's head names it, its canonical and its image.

const files: [path: string, type: RegExp][] = [
  ["/robots.txt", /^text\/plain/],
  ["/sitemap.xml", /^application\/xml/],
  ["/manifest.webmanifest", /^application\/manifest\+json/],
  ["/favicon.ico", /^image\/(x-icon|vnd\.microsoft\.icon)/],
  ["/icon.svg", /^image\/svg\+xml/],
  ["/apple-icon.png", /^image\/png/],
];

for (const [path, type] of files) {
  test(`${path} responds with its content type`, async ({ request }) => {
    const response = await request.get(path);
    expect(response.status()).toBe(200);
    expect(response.headers()["content-type"]).toMatch(type);
  });
}

test("robots.txt keeps crawlers off the dev contact sheet and points to the sitemap", async ({ request }) => {
  const body = await (await request.get("/robots.txt")).text();
  expect(body).toContain("Disallow: /dev/");
  expect(body).toMatch(/Sitemap: \S+\/sitemap\.xml/);
});

test("an icon page's head names the icon, its canonical and its own Open Graph image", async ({ page, request }) => {
  await page.goto("/icons/bell?duration=1.2");
  await expect(page).toHaveTitle("Bell animated icon · Quiver");

  // The canonical drops the tuning query, so tuned links aren't duplicates.
  const canonical = await page.locator('link[rel="canonical"]').getAttribute("href");
  expect(canonical).toMatch(/\/icons\/bell$/);
  await expect(page.locator('meta[property="og:url"]')).toHaveAttribute("content", /\/icons\/bell$/);
  await expect(page.locator('meta[property="og:title"]')).toHaveAttribute("content", "Bell animated icon");
  await expect(page.locator('meta[property="og:site_name"]')).toHaveAttribute("content", "Quiver");
  await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute("content", "summary_large_image");

  const image = await page.locator('meta[property="og:image"]').getAttribute("content");
  expect(image).toMatch(/\/icons\/bell\/opengraph-image/);
  await expect(page.locator('meta[name="twitter:image"]')).toHaveAttribute("content", image!);
  const response = await request.get(new URL(image!).pathname + new URL(image!).search);
  expect(response.status()).toBe(200);
  expect(response.headers()["content-type"]).toMatch(/^image\/png/);

  const jsonLd = JSON.parse((await page.locator('script[type="application/ld+json"]').textContent())!);
  expect(jsonLd).toMatchObject({ "@type": "CreativeWork", name: "Bell animated icon" });
  expect(jsonLd).not.toHaveProperty("license");
});

test("switching icons from the editor's list updates the head, after a prefetch on intent", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/icons/bell");
  for (const [name, title] of [
    ["bike", "Bike"],
    ["bluetooth", "Bluetooth"],
  ]) {
    const row = page.locator(`a[href="/icons/${name}"]`).first();
    await row.hover();
    await row.click();
    await page.waitForURL(`**/icons/${name}`);
    await expect(page).toHaveTitle(`${title} animated icon · Quiver`);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", new RegExp(`/icons/${name}$`));
  }
});
