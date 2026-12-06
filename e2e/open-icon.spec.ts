import { expect, type Page, test } from "@playwright/test";

// Opening an icon never freezes the page: no long main-thread task once the
// editor is up, from the icon browser or from the editor's own sidebar.

/**
 * The longest task a visitor may sit through after opening an editor. A
 * healthy open stays well under 200ms; the freeze this guards against was a
 * single ~6s task. The headroom keeps a loaded CI machine from flaking.
 */
const BUDGET_MS = 1000;
/** How long to keep watching once the editor shows (deferred work lands here). */
const SETTLE_MS = 2500;

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    const tasks: number[] = [];
    (window as unknown as { longTasks: number[] }).longTasks = tasks;
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) tasks.push(entry.duration);
    }).observe({ type: "longtask" });
  });
});

/** Waits out the settle window, then the longest task since the last call. */
async function longestTaskAfterOpening(page: Page) {
  await expect(page.getByRole("region", { name: "Code", exact: true })).toBeVisible();
  await page.waitForTimeout(SETTLE_MS);
  // A frozen main thread answers only once the task ends, so it is counted.
  return page.evaluate(() => {
    const tasks = (window as unknown as { longTasks: number[] }).longTasks;
    const longest = Math.max(0, ...tasks);
    tasks.length = 0;
    return longest;
  });
}

test("opening an icon from the browser, the featured row and the sidebar keeps the page responsive", async ({ page }) => {
  await page.goto("/icons");
  await page.getByRole("searchbox", { name: "Search icons" }).fill("bell");
  await page.getByRole("list", { name: "Icons" }).getByRole("link", { name: "bell", exact: true }).click();
  await expect(page).toHaveURL(/\/icons\/bell$/);
  expect(await longestTaskAfterOpening(page)).toBeLessThan(BUDGET_MS);

  await page.goto("/icons");
  await page.getByRole("list", { name: "Featured" }).getByRole("link", { name: "bell", exact: true }).click();
  await expect(page).toHaveURL(/\/icons\/bell$/);
  expect(await longestTaskAfterOpening(page)).toBeLessThan(BUDGET_MS);

  await page.goto("/icons/bell?size=48");
  await page.getByRole("navigation", { name: "Icons" }).getByRole("link", { name: "bell", exact: true }).click();
  await expect(page).toHaveURL(/\/icons\/bell$/);
  expect(await longestTaskAfterOpening(page)).toBeLessThan(BUDGET_MS);
});
