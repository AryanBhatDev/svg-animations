import { expect, type Page, test } from "@playwright/test";

// The landing's icon wall ("Each icon moves the way it is used"): every icon
// loops its own authored motion from page load, with no hover, focus or
// scroll needed, and only the wall's pause button stops them. Under reduced
// motion the wall starts paused and the same button starts it.

/** Which wall icons change their drawn state at least once over `ms`. */
async function movingIcons(page: Page, ms = 2400): Promise<boolean[]> {
  return page.evaluate(async (span) => {
    const icons = [...document.querySelectorAll<SVGSVGElement>("#motion .wall-icon")];
    const first = icons.map((svg) => svg.outerHTML);
    const moved = icons.map(() => false);
    const end = performance.now() + span;
    while (performance.now() < end) {
      await new Promise((resolve) => setTimeout(resolve, 60));
      icons.forEach((svg, i) => {
        if (svg.outerHTML !== first[i]) moved[i] = true;
      });
    }
    return moved;
  }, ms);
}

const pause = (page: Page) => page.locator("#motion").getByRole("button", { name: "Pause the icon wall" });
const resume = (page: Page) => page.locator("#motion").getByRole("button", { name: "Play the icon wall" });

test("every wall icon loops without any interaction, and keeps looping", async ({ page }) => {
  await page.goto("/");
  await page.locator("#motion .icon-wall").scrollIntoViewIfNeeded();
  // Keep the pointer off the wall: nothing here hovers or focuses a tile.
  await page.mouse.move(0, 0);
  await expect(page.locator("#motion .wall-icon")).toHaveCount(24);
  expect((await movingIcons(page)).every(Boolean)).toBe(true);
  // Still looping well after the first cycles.
  await page.waitForTimeout(3000);
  expect((await movingIcons(page)).every(Boolean)).toBe(true);
});

test("the wall picks up again on its own when it scrolls back into view", async ({ page }) => {
  await page.goto("/");
  await page.mouse.move(0, 0);
  await page.locator("#motion .icon-wall").scrollIntoViewIfNeeded();
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await page.waitForTimeout(800);
  await page.locator("#motion .icon-wall").scrollIntoViewIfNeeded();
  await expect(pause(page)).toBeVisible();
  expect((await movingIcons(page)).every(Boolean)).toBe(true);
});

test("pause stops every wall icon, and play starts them all again", async ({ page }) => {
  await page.goto("/");
  await page.mouse.move(0, 0);
  await page.locator("#motion .icon-wall").scrollIntoViewIfNeeded();
  await pause(page).click();
  await expect(resume(page)).toBeFocused();
  // The cycles under way finish and come to rest; then nothing moves.
  await page.waitForTimeout(3000);
  expect((await movingIcons(page)).some(Boolean)).toBe(false);

  await resume(page).press("Enter");
  await expect(pause(page)).toBeVisible();
  expect((await movingIcons(page)).every(Boolean)).toBe(true);
});

test("under reduced motion the wall starts paused, and its button starts it", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await page.mouse.move(0, 0);
  await page.locator("#motion .icon-wall").scrollIntoViewIfNeeded();
  await expect(resume(page)).toBeVisible();
  expect((await movingIcons(page)).some(Boolean)).toBe(false);

  await resume(page).click();
  await expect(pause(page)).toBeVisible();
  expect((await movingIcons(page)).every(Boolean)).toBe(true);

  await pause(page).click();
  await page.waitForTimeout(3000);
  expect((await movingIcons(page)).some(Boolean)).toBe(false);
});
