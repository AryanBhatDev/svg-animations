import { expect, type Locator, type Page, test } from "@playwright/test";

// The editor's icon sidebar: a list (icon + name) or an icons-only grid (name
// on hover or focus), chosen with a toggle above the search.

function sidebar(page: Page) {
  return page.getByRole("navigation", { name: "Icons" });
}

/** Opens an editor once the sidebar is hydrated and its index loaded (a click before that is lost). */
async function openEditor(page: Page, path: string) {
  await page.goto(path);
  await expect(sidebar(page).getByRole("searchbox", { name: "Search icons" })).toHaveAttribute(
    "placeholder",
    /Search [\d,]+ icons/,
  );
}

/** True when the element sits fully inside its scrolling list's visible area. */
async function inScrollView(link: Locator) {
  return link.evaluate((element) => {
    const scroller = element.closest("[data-icon-scroller]")!;
    const a = element.getBoundingClientRect();
    const b = scroller.getBoundingClientRect();
    return a.top >= b.top && a.bottom <= b.bottom;
  });
}

test("the list shows an icon beside each name; the grid shows icons only, named on hover and focus", async ({
  page,
}) => {
  await openEditor(page, "/icons/bell");
  const nav = sidebar(page);
  const list = nav.getByRole("button", { name: "List view" });
  const grid = nav.getByRole("button", { name: "Grid view" });
  await expect(list).toHaveAttribute("aria-pressed", "true");

  const bellRing = nav.getByRole("link", { name: "bell-ring", exact: true });
  await expect(bellRing).toHaveText("bell-ring");
  await expect(bellRing.locator("svg")).toBeVisible();

  await grid.click();
  await expect(grid).toHaveAttribute("aria-pressed", "true");
  await expect(list).toHaveAttribute("aria-pressed", "false");
  await expect(bellRing.locator("svg")).toBeVisible();
  await expect(bellRing).toHaveText("");

  const tip = page.getByTestId("icon-tip");
  await bellRing.hover();
  await expect(tip).toBeVisible();
  await expect(tip).toHaveText("bell-ring");
  await page.mouse.move(800, 400);
  await expect(tip).toBeHidden();

  await bellRing.focus();
  await expect(tip).toHaveText("bell-ring");
});

test("the current icon is highlighted and scrolled into view in both views", async ({ page }) => {
  await openEditor(page, "/icons/rocket");
  const nav = sidebar(page);
  const current = nav.locator('a[aria-current="page"]');
  await expect(current).toHaveAccessibleName("rocket");
  await expect.poll(() => inScrollView(current)).toBe(true);

  await nav.getByRole("button", { name: "Grid view" }).click();
  await expect(current).toHaveAccessibleName("rocket");
  await expect.poll(() => inScrollView(current)).toBe(true);
});

test("the view choice is remembered across icons and visits", async ({ page }) => {
  await openEditor(page, "/icons/bell");
  await sidebar(page).getByRole("button", { name: "Grid view" }).click();
  await page.goto("/icons/rocket");
  await expect(sidebar(page).getByRole("button", { name: "Grid view" })).toHaveAttribute("aria-pressed", "true");
});

test("search still filters, and opens the icon, in the grid", async ({ page }) => {
  await openEditor(page, "/icons/bell");
  const nav = sidebar(page);
  await nav.getByRole("button", { name: "Grid view" }).click();
  await nav.getByRole("searchbox", { name: "Search icons" }).fill("bell-ring");
  await nav.getByRole("link", { name: "bell-ring", exact: true }).click();
  await expect(page).toHaveURL(/\/icons\/bell-ring$/);
});

test("arrow keys move through the grid by tile and by row", async ({ page }) => {
  await openEditor(page, "/icons/bell");
  const nav = sidebar(page);
  await nav.getByRole("button", { name: "Grid view" }).click();
  await nav.getByRole("searchbox", { name: "Search icons" }).fill("arrow");
  await expect(nav.getByRole("link", { name: "arrow-big-down", exact: true })).toBeVisible();
  await page.keyboard.press("ArrowDown");
  const focused = () => page.evaluate(() => document.activeElement?.getAttribute("data-index"));
  await expect.poll(focused).toBe("0");
  await page.keyboard.press("ArrowRight");
  await expect.poll(focused).toBe("1");
  const columns = await nav.locator("[data-columns]").getAttribute("data-columns");
  expect(Number(columns)).toBeGreaterThan(1);
  await page.keyboard.press("ArrowDown");
  await expect.poll(focused).toBe(String(1 + Number(columns)));
  await page.keyboard.press("ArrowUp");
  await page.keyboard.press("ArrowUp");
  await expect(nav.getByRole("searchbox", { name: "Search icons" })).toBeFocused();
});

test("neither view shows a scrollbar, yet both scroll", async ({ page }) => {
  await openEditor(page, "/icons/bell");
  const nav = sidebar(page);
  const scroller = nav.locator("[data-icon-scroller]");
  const check = () =>
    scroller.evaluate((element: HTMLElement) => ({
      gutter: element.offsetWidth - element.clientWidth,
      width: getComputedStyle(element).scrollbarWidth,
      scrolls: element.scrollHeight > element.clientHeight,
    }));
  await expect(nav.locator("a[data-index]").first()).toBeVisible();
  expect(await check()).toEqual({ gutter: 0, width: "none", scrolls: true });
  await nav.getByRole("button", { name: "Grid view" }).click();
  expect(await check()).toEqual({ gutter: 0, width: "none", scrolls: true });
});

test("the phone-width dialog has the same toggle", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/icons/bell");
  await page.getByRole("button", { name: "Icons", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: "Icons" });
  await dialog.getByRole("button", { name: "Grid view" }).click();
  const bellRing = dialog.getByRole("link", { name: "bell-ring", exact: true });
  await expect(bellRing.locator("svg")).toBeVisible();
  await expect(bellRing).toHaveText("");
});
