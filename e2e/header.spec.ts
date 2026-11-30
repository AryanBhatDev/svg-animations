import { expect, test, type Locator, type Page } from "@playwright/test";

// The site header stays on screen while the page scrolls. These check that it
// never lies over the content it is meant to sit above.

const header = (page: Page) => page.locator("body > header");

async function expectBelowHeader(page: Page, target: Locator) {
  await expect(target).toBeVisible();
  const headerBox = (await header(page).boundingBox())!;
  const box = (await target.boundingBox())!;
  expect(box.y).toBeGreaterThanOrEqual(headerBox.y + headerBox.height - 1);
}

test("after leaving the landing page, the header no longer covers the next page", async ({ page }) => {
  await page.goto("/");
  // The landing shows the same site footer as every other page.
  await expect(page.getByRole("contentinfo")).toBeAttached();
  await page.getByRole("main").getByRole("link", { name: "Browse icons" }).first().click();
  await expect(page).toHaveURL(/\/icons$/);
  await expectBelowHeader(page, page.getByRole("heading", { level: 1 }));
  await expect(page.getByRole("contentinfo")).toBeVisible();

  await page.getByRole("main").getByRole("link", { name: "bell-ring" }).first().click();
  await expect(page).toHaveURL(/\/icons\/bell-ring$/);
  await expectBelowHeader(page, page.getByRole("navigation", { name: "Icons" }).getByRole("searchbox"));
});

test("an in-page link lands its section below the header", async ({ page }) => {
  await page.goto("/docs");
  await page.getByRole("navigation", { name: "On this page" }).getByRole("link", { name: "Triggers" }).click();
  await expectBelowHeader(page, page.getByRole("heading", { name: "Triggers", level: 2 }));
});

test.describe("on a phone", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("the controls panel's own header sticks below the site header", async ({ page }) => {
    // Normal's panel: long enough to scroll.
    await page.goto("/icons/bell?mode=normal");
    const controls = page.getByRole("complementary", { name: "Controls" });
    await expect(controls.getByRole("button", { name: "Copy parameters" })).toBeVisible();
    // Scroll well into the panel, past its header's starting place.
    await controls.getByRole("slider", { name: "Stagger" }).scrollIntoViewIfNeeded();
    await page.mouse.wheel(0, 400);
    await expectBelowHeader(page, controls.getByRole("button", { name: "Copy parameters" }));
  });
});
