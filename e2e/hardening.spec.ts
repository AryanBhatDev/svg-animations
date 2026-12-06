import { expect, test, type Page } from "@playwright/test";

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

/** Sets the root font size before the page lays out, as a large browser text setting does. */
async function scaleText(page: Page, size: string) {
  await page.addInitScript((value) => {
    document.addEventListener("DOMContentLoaded", () => (document.documentElement.style.fontSize = value));
  }, size);
}

// Large text (Chrome's "Very large" font is 150%; Android text scaling goes
// past 200%) grows the header's rem-sized links and buttons while the phone
// stays 390px wide: every header control stays on screen.
for (const scale of ["150%", "200%"]) {
  test(`the header keeps every control on a 390px screen at ${scale} text`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await scaleText(page, scale);
    await page.goto("/icons");
    const banner = page.getByRole("banner");
    for (const control of [
      banner.getByRole("link", { name: "Quiver" }),
      banner.getByRole("link", { name: "Icons" }),
      banner.getByRole("link", { name: "Docs" }),
      banner.getByRole("button", { name: /theme/ }),
    ]) {
      await expect(control).toBeInViewport({ ratio: 1 });
    }
  });
}

test("the stage caption wraps beside Reset and Replay at 150% text", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await scaleText(page, "150%");
  await page.goto("/icons/chart-candlestick");
  const caption = page.getByText(/× preview/).locator("xpath=..");
  const reset = page.getByRole("button", { name: "Reset to default" }).first();
  await expect(caption).toBeVisible();
  const text = await caption.evaluate((el) => {
    const range = document.createRange();
    range.selectNodeContents(el);
    return range.getBoundingClientRect().right;
  });
  expect(text).toBeLessThanOrEqual((await reset.boundingBox())!.x);
});

test("on a phone at 150% text the stage keeps its caption, buttons and size labels apart and inside", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await scaleText(page, "150%");
  await page.goto("/icons/bell");
  const stage = (await page.locator(".playground-stage").boundingBox())!;
  const caption = await page.getByText(/× preview/).locator("xpath=..").evaluate((el) => {
    const range = document.createRange();
    range.selectNodeContents(el);
    const { left, right, top, bottom } = range.getBoundingClientRect();
    return { left, right, top, bottom };
  });
  for (const name of ["Reset to default", "Replay"]) {
    const button = (await page.locator(".playground-stage").getByRole("button", { name }).boundingBox())!;
    const overlaps =
      caption.right > button.x && caption.left < button.x + button.width && caption.bottom > button.y && caption.top < button.y + button.height;
    expect(overlaps, `caption overlaps ${name}`).toBe(false);
    expect(button.x + button.width).toBeLessThanOrEqual(stage.x + stage.width);
  }
  for (const label of await page.getByRole("list", { name: "Real sizes" }).locator("span").all()) {
    const box = (await label.boundingBox())!;
    expect(box.x).toBeGreaterThanOrEqual(stage.x);
    expect(box.x + box.width).toBeLessThanOrEqual(stage.x + stage.width);
  }
});
