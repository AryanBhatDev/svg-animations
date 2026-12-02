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

test("choosing another icon keeps the sidebar: same node, scroll, search and focus; only the editor changes", async ({
  page,
}) => {
  await openEditor(page, "/icons/bell");
  const nav = sidebar(page);
  const scroller = nav.locator("[data-icon-scroller]");
  const search = nav.getByRole("searchbox", { name: "Search icons" });
  // Cold load: the current icon is scrolled into view.
  await expect(nav.locator('a[aria-current="page"]')).toBeInViewport();

  // Tag the list's DOM node: a remount would lose the tag.
  await scroller.evaluate((element) => element.setAttribute("data-kept", "yes"));
  await search.fill("a");
  await scroller.evaluate((element) => (element.scrollTop = 600));
  const link = nav.locator('a[data-index="20"]');
  await expect(link).toBeInViewport();
  const name = (await link.textContent())!;
  expect(name).not.toBe("bell");

  await link.click();
  await expect(page).toHaveURL(new RegExp(`/icons/${name}$`));
  await expect(page.getByRole("region", { name: "Playground" }).getByRole("img", { name, exact: true })).toBeVisible();
  await expect(page.getByRole("region", { name: "Code", exact: true })).toContainText(`${name}.tsx`);

  await expect(scroller).toHaveAttribute("data-kept", "yes");
  expect(await scroller.evaluate((element) => element.scrollTop)).toBe(600);
  await expect(search).toHaveValue("a");
  await expect(nav.locator('a[aria-current="page"]')).toHaveText(name);
  await expect(nav.getByRole("link", { name, exact: true })).toBeFocused();
  // The editor page itself holds one list's worth of nothing: only the layout's list.
  await expect(page.locator("[data-icon-scroller]")).toHaveCount(1);
});

test("a keyboard Enter on an icon keeps focus on its link after the navigation", async ({ page }) => {
  await openEditor(page, "/icons/bell");
  const nav = sidebar(page);
  await nav.getByRole("searchbox", { name: "Search icons" }).fill("wake");
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/icons\/alarm-clock$/);
  const link = nav.getByRole("link", { name: "alarm-clock", exact: true });
  await expect(link).toHaveAttribute("aria-current", "page");
  await expect(link).toBeFocused();
});

test("the list prefetches an icon on intent, not as rows scroll into view", async ({ page }) => {
  const prefetched: string[] = [];
  page.on("request", (request) => {
    const url = new URL(request.url());
    if (url.pathname.startsWith("/icons/") && request.headers()["rsc"]) prefetched.push(url.pathname);
  });
  await openEditor(page, "/icons/bell");
  const nav = sidebar(page);
  await nav.locator("[data-icon-scroller]").evaluate((element) => (element.scrollTop = 2000));
  await page.waitForTimeout(800);
  expect(prefetched).toEqual([]);

  const link = nav.locator("a[data-index]").filter({ visible: true }).nth(2);
  const name = (await link.textContent())!;
  await link.hover();
  await expect.poll(() => prefetched).toContain(`/icons/${name}`);
});

test("the editor page carries only its own icon: the summaries come from the layout", async ({ page }) => {
  await openEditor(page, "/icons/bell");
  const nav = sidebar(page);
  // An in-app switch fetches the new page's payload, which must not repeat every icon.
  const payload = page.waitForResponse(
    (response) => new URL(response.url()).pathname === "/icons/check" && !!response.request().headers()["rsc"],
  );
  await nav.getByRole("searchbox", { name: "Search icons" }).fill("check");
  await nav.getByRole("link", { name: "check", exact: true }).click();
  await expect(page).toHaveURL(/\/icons\/check$/);
  const body = await (await payload).text();
  // Every other icon's name would appear if the summaries came along.
  for (const other of ["alarm-clock", "umbrella", "piggy-bank"]) expect(body).not.toContain(`"${other}"`);
});
