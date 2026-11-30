import { expect, type Page, test } from "@playwright/test";

// /dev/custom-preview: the owner's taste check for the hand-made batch. It
// works under `next dev` (the "dev" project) and is a 404 in the production
// build (the "chromium" project).

/** Collects console errors and uncaught page errors. */
function watchErrors(page: Page) {
  const errors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  page.on("pageerror", (error) => errors.push(error.message));
  return errors;
}

/** Whether any part of the icon is off its static frame (turned, moved or mid-draw). */
const isMoving = (page: Page, selector: string) =>
  page.locator(selector).evaluate((svg) =>
    [...svg.querySelectorAll("[data-motion-part]")].some((g) => getComputedStyle(g).transform !== "none") ||
    [...svg.querySelectorAll("[stroke-dasharray]")].length > 0,
  );

test("shows the batch live on hover, loop and click, with each icon's rationale", { tag: "@dev" }, async ({
  page,
}, testInfo) => {
  test.skip(testInfo.project.name !== "dev", "development only");
  const errors = watchErrors(page);
  await page.goto("/dev/custom-preview");

  await expect(page.getByRole("heading", { level: 1 })).toContainText("Custom animations");
  const cards = page.locator("[data-icon]");
  expect(await cards.count()).toBeGreaterThanOrEqual(28);
  for (const name of ["bell", "clock", "alarm-clock", "basketball", "accessibility", "heart", "play", "pause"]) {
    const card = page.locator(`[data-icon="${name}"]`);
    await expect(card.locator("svg")).toHaveCount(3);
    await expect(card.getByRole("heading", { level: 2 })).toHaveText(name);
  }
  await expect(page.locator('[data-icon="accessibility"]')).toContainText("the wheel");

  // Hover plays; loop plays by itself; click plays.
  const hover = '[data-preview="bell-hover"]';
  expect(await isMoving(page, hover)).toBe(false);
  await page.locator(hover).hover();
  await expect.poll(() => isMoving(page, hover)).toBe(true);
  await expect.poll(() => isMoving(page, '[data-preview="clock-loop"]')).toBe(true);
  await page.mouse.move(0, 0);
  await page.locator('[data-preview="heart-click"]').click();
  await expect.poll(() => isMoving(page, '[data-preview="heart-click"]')).toBe(true);
  // And it comes back to rest.
  await expect.poll(() => isMoving(page, hover), { timeout: 3000 }).toBe(false);

  expect(errors).toEqual([]);
});

test("is not reachable in a production build", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "chromium", "production only");
  const response = await page.goto("/dev/custom-preview");
  expect(response?.status()).toBe(404);
  await expect(page.locator("[data-icon]")).toHaveCount(0);
});
