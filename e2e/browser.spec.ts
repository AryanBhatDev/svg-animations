import { gzipSync } from "node:zlib";
import { expect, type Locator, type Page, test } from "@playwright/test";

// The /icons browser on the new catalog: featured, search, categories,
// keyboard, and the hover preview.

const grid = (page: Page) => page.getByRole("list", { name: "Icons" });
const search = (page: Page) => page.getByRole("searchbox", { name: "Search icons" });

/**
 * Samples the rotation of bell's body inside `tile` on every frame while
 * `act` runs and for `ms` after: the largest swing, and the last reading.
 */
async function ringWhile(tile: Locator, act: () => Promise<void>, ms = 1500) {
  await tile.evaluate((el, ms) => {
    const w = window as unknown as { __ring: Promise<{ peak: number; last: number }> };
    w.__ring = new Promise((resolve) => {
      let peak = 0;
      let last = 0;
      const until = performance.now() + ms;
      const tick = () => {
        const transform = getComputedStyle(el.querySelector('[data-part="body"]')!).transform;
        const m = transform === "none" ? new DOMMatrix() : new DOMMatrix(transform);
        last = (Math.atan2(m.b, m.a) * 180) / Math.PI;
        peak = Math.max(peak, Math.abs(last));
        if (performance.now() < until) requestAnimationFrame(tick);
        else resolve({ peak, last });
      };
      requestAnimationFrame(tick);
    });
  }, ms);
  await act();
  return tile.page().evaluate(() => (window as unknown as { __ring: Promise<{ peak: number; last: number }> }).__ring);
}

for (const width of [1280, 1440, 768]) {
  test(`every featured caption fits on its tile at ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/icons");
    const featured = page.getByRole("list", { name: "Featured" });
    await expect(featured.getByRole("link")).toHaveCount(12);
    const clipped = await featured.locator("a span").evaluateAll((spans) =>
      spans
        .filter((s) => s.textContent && !s.querySelector("svg"))
        .filter((s) => s.scrollWidth > s.clientWidth + 0.5 || s.scrollHeight > s.clientHeight + 0.5)
        .map((s) => s.textContent),
    );
    expect(clipped).toEqual([]);
  });
}

test("lists bell, featured and in the grid, linking to its editor", async ({ page }) => {
  await page.goto("/icons");
  const featured = page.getByRole("list", { name: "Featured" });
  await expect(featured.getByRole("link", { name: "bell", exact: true })).toHaveAttribute("href", "/icons/bell");
  await expect(featured).toContainText("Bell");
  const FEATURED = [
    "bell", "settings", "arrow-right", "heart", "search", "download",
    "mail", "check", "eye", "rocket", "camera", "shopping-cart",
  ];
  await expect(featured.getByRole("link")).toHaveCount(FEATURED.length);
  expect(await featured.getByRole("link").evaluateAll((links) => links.map((a) => a.getAttribute("href")))).toEqual(
    expect.arrayContaining(FEATURED.map((name) => `/icons/${name}`)),
  );
  await expect(grid(page).getByRole("link", { name: "bell", exact: true })).toHaveAttribute("href", "/icons/bell");
  await expect(page.getByText("304 icons", { exact: true })).toBeVisible();

  // The grid is windowed (only rows near the viewport render): scroll it end
  // to end, collecting every tile that renders, so the count is the whole
  // catalogue whatever the viewport.
  const seen = new Set<string>();
  for (let y = 0; ; ) {
    await page.evaluate((y) => window.scrollTo(0, y), y);
    await page.waitForTimeout(50);
    for (const name of await grid(page).getByRole("link").evaluateAll((links) => links.map((a) => a.getAttribute("href")))) {
      if (name) seen.add(name);
    }
    const { bottom, step } = await page.evaluate(() => ({
      bottom: window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 1,
      step: window.innerHeight / 2,
    }));
    if (bottom) break;
    y += step;
  }
  expect(seen.size).toBe(304);
});

test("search finds bell by name, tag and alias, and offers a way out when nothing matches", async ({ page }) => {
  await page.goto("/icons");
  const bell = grid(page).getByRole("link", { name: "bell", exact: true });
  for (const query of ["bel", "ring", "notifications"]) {
    await search(page).fill(query);
    await expect(bell).toBeVisible();
  }
  await search(page).fill("zzzz");
  await expect(bell).toHaveCount(0);
  await page.getByRole("button", { name: "Clear filters" }).click();
  await expect(search(page)).toHaveValue("");
  await expect(bell).toBeVisible();

  // Escape clears the field.
  await search(page).fill("zzzz");
  await search(page).press("Escape");
  await expect(search(page)).toHaveValue("");
  await expect(bell).toBeVisible();
});

test("categories filter the grid, with their counts", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/icons");
  const categories = page.getByRole("navigation", { name: /^Categories/ });
  await expect(categories.getByRole("button")).toHaveText(["All icons304", "Arrows22", "Interface118", "Communication33", "Files28", "Media28", "Commerce21", "Finance13", "Devices29", "Weather16", "Charts13", "Security16", "People19", "Maps18", "Time11", "Development27"]);
  const all = categories.getByRole("button", { name: /^All icons/ });
  await expect(all).toHaveAttribute("aria-pressed", "true");

  await categories.getByRole("button", { name: /^Communication/ }).click();
  await expect(categories.getByRole("button", { name: /^Communication/ })).toHaveAttribute("aria-pressed", "true");
  await expect(grid(page).getByRole("link", { name: "bell", exact: true })).toBeVisible();

  // A query that misses in a category shows the empty state, not the grid.
  await search(page).fill("zzzz");
  await expect(grid(page)).toHaveCount(0);
  await search(page).fill("");
  await all.click();
  await expect(all).toHaveAttribute("aria-pressed", "true");
});

test("on a narrow screen, the category select filters the grid", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/icons");
  const select = page.getByLabel("Category");
  await expect(select.locator("option")).toHaveText(["All categories", "Arrows (22)", "Interface (118)", "Communication (33)", "Files (28)", "Media (28)", "Commerce (21)", "Finance (13)", "Devices (29)", "Weather (16)", "Charts (13)", "Security (16)", "People (19)", "Maps (18)", "Time (11)", "Development (27)"]);
  await select.selectOption("Interface");
  // Only the first rows render on a narrow screen, so check an icon at the top of Interface.
  await expect(grid(page).getByRole("link", { name: "alert-circle", exact: true })).toBeVisible();
  await expect(grid(page).getByRole("link", { name: "activity" })).toHaveCount(0);
  await select.selectOption("");
  // The grid is windowed: on a narrow screen only its first rows are rendered, so check an icon there.
  await expect(grid(page).getByRole("link", { name: "activity" })).toBeVisible();
});

test("the keyboard: / jumps to the search, Tab reaches bell and plays its preview, Enter opens it", async ({ page }) => {
  await page.goto("/icons");
  await page.locator("body").click({ position: { x: 5, y: 300 } });
  await page.keyboard.press("/");
  await expect(search(page)).toBeFocused();
  await page.keyboard.type("bell");
  const bell = grid(page).getByRole("link", { name: "bell", exact: true });
  await expect(bell).toBeVisible();

  // Tab through the toolbar and categories to the tile: focus plays its preview.
  const ring = await ringWhile(
    bell,
    async () => {
      for (let i = 0; i < 20 && !(await bell.evaluate((el) => el === document.activeElement)); i++) {
        await page.keyboard.press("Tab");
      }
    },
    2500,
  );
  await expect(bell).toBeFocused();
  expect(ring.peak).toBeGreaterThan(5);
  expect(ring.last).toBeCloseTo(0, 5);

  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/icons\/bell$/);
  await expect(page.getByRole("region", { name: "Playground" }).getByRole("img", { name: "bell", exact: true })).toBeVisible();
});

test("the grid is one Tab stop that the arrow keys, Home and End move through", async ({ page }) => {
  await page.goto("/icons");
  const links = grid(page).getByRole("link");
  await expect(links.nth(5)).toBeVisible();
  const columns = Number(
    await grid(page).evaluate((el) => getComputedStyle(el).gridTemplateColumns.split(" ").length),
  );
  const focused = () => page.evaluate(() => (document.activeElement as HTMLElement).dataset.index);

  // Only one tile takes Tab.
  expect(await grid(page).locator('a:not([tabindex="-1"])').count()).toBe(1);
  await links.first().focus();
  await page.keyboard.press("ArrowRight");
  expect(await focused()).toBe("1");
  await page.keyboard.press("ArrowDown");
  expect(await focused()).toBe(String(1 + columns));
  await page.keyboard.press("ArrowLeft");
  await page.keyboard.press("ArrowUp");
  expect(await focused()).toBe("0");
  expect(await grid(page).locator('a:not([tabindex="-1"])').count()).toBe(1);

  // End scrolls the last icon into view and focuses it; Home comes back.
  await page.keyboard.press("End");
  await expect.poll(async () => Number(await focused())).toBeGreaterThan(200);
  await expect(page.locator(":focus")).toBeInViewport();
  await page.keyboard.press("Home");
  await expect.poll(focused).toBe("0");
  await expect(links.first()).toBeInViewport();
});

test("the page's RSC payload carries no motion and stays under 40 KB gzip; the motion comes in one static file", async ({ request }) => {
  const rsc = await request.get("/icons", { headers: { RSC: "1" } });
  expect(rsc.headers()["content-type"]).toContain("text/x-component");
  const body = await rsc.body();
  expect(body.includes('"steps":')).toBe(false);
  expect(gzipSync(body, { level: 9 }).length).toBeLessThan(40 * 1024);

  const motions = await request.get("/icons/previews.json");
  expect(motions.ok()).toBe(true);
  const table = await motions.json();
  expect(Object.keys(table)).toHaveLength(304);
  expect(table.bell.motion.steps.length).toBeGreaterThan(0);
  expect(table.bell.defaults.duration).toBeGreaterThan(0);
});

test("a tile hovered before the motion has loaded still rings once it lands", async ({ page }) => {
  // Hold the motion file back until the pointer is on bell.
  let release!: () => void;
  const held = new Promise<void>((resolve) => (release = resolve));
  await page.route("**/icons/previews.json", async (route) => {
    await held;
    await route.continue();
  });
  await page.goto("/icons");
  const tile = grid(page).getByRole("link", { name: "bell", exact: true });
  // In view and done scrolling: a hover mid-scroll waits for the pointer's next move.
  await tile.scrollIntoViewIfNeeded();
  await page.waitForTimeout(300);
  const ring = await ringWhile(
    tile,
    async () => {
      await tile.hover();
      await page.waitForTimeout(200);
      release();
    },
    2500,
  );
  expect(ring.peak).toBeGreaterThan(5);
  expect(ring.last).toBeCloseTo(0, 5);
});

test("hovering a tile rings its bell, which comes to rest", async ({ page }) => {
  await page.goto("/icons");
  const tile = grid(page).getByRole("link", { name: "bell", exact: true });
  await expect(tile.locator('[data-part="body"]')).toHaveCount(1);
  // In view and done scrolling: a hover mid-scroll waits for the pointer's next move.
  await tile.scrollIntoViewIfNeeded();
  const idle = await ringWhile(tile, async () => {}, 300);
  expect(idle.peak).toBe(0);
  const ring = await ringWhile(tile, () => tile.hover());
  expect(ring.peak).toBeGreaterThan(5);
  expect(ring.last).toBeCloseTo(0, 5);
});

// On a phone the category menu shares a row with the results summary. The
// summary changes length as results land, a beat after each keystroke, and
// must not resize the menu beside it.
test("on a phone, typing a search never resizes the category menu", async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const page = await context.newPage();
  await page.goto("/icons");
  const select = page.getByLabel("Category");
  const before = (await select.boundingBox())!;
  for (const text of ["arr", "zzzz", "a very long query that wraps"]) {
    await search(page).fill(text);
    await expect(page.locator("p[aria-live]").filter({ hasText: text.slice(0, 4) })).toBeVisible();
    const box = (await select.boundingBox())!;
    expect(box.x).toBeCloseTo(before.x, 0);
    expect(box.width).toBeCloseTo(before.width, 0);
  }
  await context.close();
});
