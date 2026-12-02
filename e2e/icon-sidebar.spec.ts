import { expect, type Page, test } from "@playwright/test";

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
    /^Search [\d,]+ icons?$/,
  );
}

test("the list shows an icon beside each name; the grid shows icons only, named on hover and focus", async ({
  page,
}) => {
  await openEditor(page, "/icons/bell");
  const nav = sidebar(page);
  const list = nav.getByRole("button", { name: "List view" });
  const grid = nav.getByRole("button", { name: "Grid view" });
  await expect(list).toHaveAttribute("aria-pressed", "true");

  const bell = nav.getByRole("link", { name: "bell", exact: true });
  await expect(bell).toHaveText("bell");
  await expect(bell.locator("svg")).toBeVisible();

  await grid.click();
  await expect(grid).toHaveAttribute("aria-pressed", "true");
  await expect(list).toHaveAttribute("aria-pressed", "false");
  await expect(bell.locator("svg")).toBeVisible();
  await expect(bell).toHaveText("");

  const tip = page.getByTestId("icon-tip");
  await bell.hover();
  await expect(tip).toBeVisible();
  await expect(tip).toHaveText("bell");
  await page.mouse.move(800, 400);
  await expect(tip).toBeHidden();

  await bell.focus();
  await expect(tip).toHaveText("bell");
});

test("the current icon is highlighted in both views", async ({ page }) => {
  await openEditor(page, "/icons/bell");
  const nav = sidebar(page);
  const current = nav.locator('a[aria-current="page"]');
  await expect(current).toHaveAccessibleName("bell");
  await expect(current).toBeInViewport();

  await nav.getByRole("button", { name: "Grid view" }).click();
  await expect(current).toHaveAccessibleName("bell");
  await expect(current).toBeInViewport();
});

test("the view choice is remembered across visits in a session", async ({ page }) => {
  await openEditor(page, "/icons/bell");
  await sidebar(page).getByRole("button", { name: "Grid view" }).click();
  await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Icons" }).click();
  await page.getByRole("list", { name: "Icons" }).getByRole("link", { name: "bell", exact: true }).click();
  await expect(page).toHaveURL(/\/icons\/bell$/);
  await expect(sidebar(page).getByRole("button", { name: "Grid view" })).toHaveAttribute("aria-pressed", "true");
});

test("search filters by name, tag and alias, says when nothing matches, and opens the icon", async ({ page }) => {
  await openEditor(page, "/icons/bell");
  const nav = sidebar(page);
  const search = nav.getByRole("searchbox", { name: "Search icons" });
  const bell = nav.getByRole("link", { name: "bell", exact: true });

  for (const query of ["bel", "alarm", "notifications"]) {
    await search.fill(query);
    await expect(bell).toBeVisible();
  }
  await search.fill("zzzz");
  await expect(bell).toHaveCount(0);
  await expect(nav.getByText("No icons match “zzzz”.")).toBeVisible();

  await nav.getByRole("button", { name: "Grid view" }).click();
  await search.fill("bell");
  await bell.click();
  await expect(page).toHaveURL(/\/icons\/bell$/);
});

test("arrow keys move from the search into the list and back, in both views", async ({ page }) => {
  await openEditor(page, "/icons/bell");
  const nav = sidebar(page);
  const search = nav.getByRole("searchbox", { name: "Search icons" });
  const focused = () => page.evaluate(() => document.activeElement?.getAttribute("data-index"));

  for (const view of ["List view", "Grid view"]) {
    await nav.getByRole("button", { name: view }).click();
    await search.fill("wake");
    await page.keyboard.press("ArrowDown");
    await expect.poll(focused).toBe("0");
    await expect(nav.getByRole("link", { name: "alarm-clock", exact: true })).toBeFocused();
    // The last icon is the first: End and arrow keys stay on it.
    await page.keyboard.press("End");
    await expect.poll(focused).toBe("0");
    await page.keyboard.press("ArrowUp");
    await expect(search).toBeFocused();
  }

  // Enter opens the focused icon.
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/icons\/alarm-clock$/);
});

test("neither view shows a scrollbar", async ({ page }) => {
  await openEditor(page, "/icons/bell");
  const nav = sidebar(page);
  const scroller = nav.locator("[data-icon-scroller]");
  const check = () =>
    scroller.evaluate((element: HTMLElement) => ({
      gutter: element.offsetWidth - element.clientWidth,
      width: getComputedStyle(element).scrollbarWidth,
    }));
  await expect(nav.locator("a[data-index]").first()).toBeVisible();
  expect(await check()).toEqual({ gutter: 0, width: "none" });
  await nav.getByRole("button", { name: "Grid view" }).click();
  expect(await check()).toEqual({ gutter: 0, width: "none" });
});

test("the phone-width dialog has the same toggle", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/icons/bell");
  await page.getByRole("button", { name: "Icons", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: "Icons" });
  await dialog.getByRole("button", { name: "Grid view" }).click();
  const bell = dialog.getByRole("link", { name: "bell", exact: true });
  await expect(bell.locator("svg")).toBeVisible();
  await expect(bell).toHaveText("");
  await bell.click();
  await expect(page).toHaveURL(/\/icons\/bell$/);
});
