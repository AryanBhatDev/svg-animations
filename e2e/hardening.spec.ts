import { expect, test } from "@playwright/test";

// Worst-case paths: a URL that doesn't exist, a query nobody would type.

for (const path of ["/no-such-page", "/icons/no-such-icon"]) {
  test(`${path} is a 404 that says what happened and offers a way on`, async ({ page }) => {
    const res = await page.goto(path);
    expect(res?.status()).toBe(404);
    const main = page.locator("main");
    await expect(main.getByRole("heading", { level: 1 })).toHaveText("This page doesn’t exist");
    await expect(main.getByRole("link", { name: "Browse icons" })).toHaveAttribute("href", "/icons");
    await expect(main.getByRole("link", { name: "Go home" })).toHaveAttribute("href", "/");
    // The site's chrome is still there.
    await expect(page.getByRole("banner")).toBeVisible();
  });
}

for (const width of [1440, 390]) {
  test(`an unbroken search query never scrolls the page sideways at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/icons");
    await page.getByPlaceholder("Search by name, tag or alias").fill("x".repeat(240));
    await expect(page.getByRole("heading", { name: /No icon matches/ })).toBeVisible();
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(0);
  });
}

// 320px is 400% zoom on a 1280px window (WCAG reflow): nothing scrolls sideways,
// and the longest icon name keeps its whole title in the editor.
for (const path of ["/", "/icons", "/icons/chart-candlestick", "/docs"]) {
  test(`${path} reflows at 320px without sideways scroll`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 700 });
    await page.goto(path, { waitUntil: "networkidle" });
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(0);
    if (path === "/icons/chart-candlestick") {
      const title = page.getByRole("heading", { level: 1, name: "chart-candlestick" });
      expect(await title.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
    }
  });
}
