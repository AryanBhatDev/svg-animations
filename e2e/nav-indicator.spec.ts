import { expect, test, type Page } from "@playwright/test";

// The header's active-link indicator slides between Icons and Docs as a
// shared-layout transition, and jumps straight there under reduced motion.

type Box = { x: number; y: number; width: number };

const nav = (page: Page) => page.getByRole("navigation", { name: "Main" });
const indicator = (page: Page) => page.locator("[data-nav-indicator]");

/** Records the indicator's box on every frame while `act` runs, for `ms`. */
async function sampleWhile(page: Page, act: () => Promise<void>, ms = 700): Promise<Box[]> {
  await page.evaluate(() => {
    const w = window as unknown as { __boxes: Box[]; __sampling: boolean };
    w.__boxes = [];
    w.__sampling = true;
    const tick = () => {
      const el = document.querySelector("[data-nav-indicator]");
      if (el) {
        const r = el.getBoundingClientRect();
        w.__boxes.push({ x: r.x, y: r.y, width: r.width });
      }
      if (w.__sampling) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
  await act();
  await page.waitForTimeout(ms);
  return page.evaluate(() => {
    const w = window as unknown as { __boxes: Box[]; __sampling: boolean };
    w.__sampling = false;
    return w.__boxes;
  });
}

async function boxUnder(page: Page, label: string) {
  return (await nav(page).getByRole("link", { name: label }).boundingBox())!;
}

test("the indicator sits under the current section and stays there on a nested page", async ({ page }) => {
  await page.goto("/icons");
  await expect(indicator(page)).toHaveCount(1);
  const link = await boxUnder(page, "Icons");
  const box = (await indicator(page).boundingBox())!;
  expect(box.x).toBeGreaterThanOrEqual(link.x);
  expect(box.x + box.width).toBeLessThanOrEqual(link.x + link.width);

  await page.getByRole("main").getByRole("list", { name: "Icons" }).getByRole("link", { name: "bell", exact: true }).click();
  await expect(page).toHaveURL(/\/icons\/bell$/);
  await expect(nav(page).getByRole("link", { name: "Icons" })).toHaveAttribute("aria-current", "page");
  await expect(indicator(page)).toHaveCount(1);

  await page.goto("/");
  await expect(indicator(page)).toHaveCount(0);
});

test("the indicator slides from Docs to Icons, inside the header, even from a scrolled page", async ({ page }) => {
  await page.goto("/docs");
  await page.mouse.wheel(0, 3000);
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(500);
  const from = (await indicator(page).boundingBox())!;

  const boxes = await sampleWhile(page, () => nav(page).getByRole("link", { name: "Icons" }).click());
  await expect(page).toHaveURL(/\/icons$/);
  const to = (await indicator(page).boundingBox())!;
  expect(to.x).toBeLessThan(from.x - 10);

  // It passed through the space between the two links rather than jumping.
  const between = boxes.filter((b) => b.x < from.x - 4 && b.x > to.x + 4);
  expect(between.length).toBeGreaterThan(0);
  // It never left the header's bottom edge on the way.
  for (const b of boxes) expect(Math.abs(b.y - to.y)).toBeLessThan(2);
});

test.describe("with reduced motion", () => {
  test.use({ reducedMotion: "reduce" });

  test("the indicator switches links instantly", async ({ page }) => {
    await page.goto("/docs");
    const from = (await indicator(page).boundingBox())!;
    const boxes = await sampleWhile(page, () => nav(page).getByRole("link", { name: "Icons" }).click());
    await expect(page).toHaveURL(/\/icons$/);
    const to = (await indicator(page).boundingBox())!;
    expect(to.x).toBeLessThan(from.x - 10);
    expect(boxes.filter((b) => b.x < from.x - 4 && b.x > to.x + 4)).toHaveLength(0);
  });
});
