import { expect, test } from "@playwright/test";

// The landing page's live demos: the walkthrough's install command follows
// the picks, and the page never scrolls sideways.

test("the walkthrough's install command follows the trigger you pick", async ({ page }) => {
  await page.goto("/");
  const walkthrough = page.locator("#how-it-works");
  const command = walkthrough.getByLabel("Install command");
  // The icon's own defaults install by its namespaced name.
  await expect(walkthrough.getByRole("group", { name: "Icon" }).getByRole("button", { name: "bell", exact: true })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await expect(command).toContainText(/shadcn@latest add @quiver-svg\/bell$/);

  // A tuned one installs from its direct URL.
  await walkthrough.getByRole("group", { name: "Trigger" }).getByRole("button", { name: "Click" }).click();
  await expect(command).toContainText(/shadcn@latest add "\S+\/r\/bell\.json\?trigger=click"$/);

  await walkthrough.getByRole("group", { name: "Package manager" }).getByRole("button", { name: "pnpm" }).click();
  await expect(command).toContainText(/^\$?\s*pnpm dlx shadcn@latest add/);
});

test("the walkthrough's package manager is the editor's too, and is remembered", async ({ page }) => {
  await page.goto("/");
  const walkthrough = page.locator("#how-it-works");
  await walkthrough.getByRole("group", { name: "Package manager" }).getByRole("button", { name: "bun" }).click();
  await page.goto("/icons/bell");
  const cli = page.getByRole("region", { name: "Code", exact: true }).getByRole("tabpanel", { name: "CLI" });
  await expect(cli.getByLabel("Install command", { exact: true })).toHaveText(/^bunx --bun shadcn@latest add/);
  await page.goto("/");
  await expect(walkthrough.getByLabel("Install command")).toContainText(/bunx --bun shadcn@latest add/);
});

for (const [width, height] of [
  [1440, 900],
  [390, 844],
]) {
  test(`the close and the footer share the last screen at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto("/");
    const close = page.locator("#get-started");
    // One primary action per view: the hero has Browse icons, the close does not.
    await expect(close.getByRole("link", { name: "Browse icons" })).toHaveCount(0);
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    const footer = page.getByRole("contentinfo");
    await expect
      .poll(async () => {
        const [c, f] = [(await close.boundingBox())!, (await footer.boundingBox())!];
        return Math.round(c.height + f.height);
      })
      .toBeGreaterThanOrEqual(height - 1);
    // On a wide screen nothing is left over: the footer ends at the screen's bottom edge.
    if (width >= 640) {
      const [c, f] = [(await close.boundingBox())!, (await footer.boundingBox())!];
      expect(Math.abs(c.height + f.height - height)).toBeLessThanOrEqual(1);
    }
  });
}

test("the walkthrough's manual tab shows the generated component", async ({ page }) => {
  await page.goto("/");
  const walkthrough = page.locator("#how-it-works");
  await walkthrough.getByRole("group", { name: "How to install" }).getByRole("button", { name: "Manual" }).click();
  await expect(walkthrough.getByLabel("BellIcon.tsx, the generated component")).toContainText(
    "export const BellIcon = forwardRef",
  );
});

test("the hero mini-editor has no versions UI", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(".hero-dials").getByRole("slider").first()).toBeVisible();
  await expect(page.getByRole("button", { name: "Save version" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: /^All versions/ })).toHaveCount(0);
  await expect(page.getByRole("listbox", { name: "Versions" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Versions" })).toHaveCount(0);
});

for (const width of [1440, 1024, 768, 390, 320]) {
  test(`no sideways scroll at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/");
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    expect(overflow).toBeLessThanOrEqual(0);
  });
}

/** Words from the old product that must not reach a visitor. */
const RETIRED = /lucide|layer|preset|tier|famil|fallback|\bmodes?\b/i;

test("the landing describes the product it is: no retired words", async ({ page }) => {
  await page.goto("/");
  // The icon list names the `layers` icon on a line of its own; that's a catalog
  // name, not the old product's word.
  expect((await page.locator("main").innerText()).replace(/^layers$/gm, "")).not.toMatch(RETIRED);
  expect(await page.title()).not.toMatch(RETIRED);
});

test("the hero lets you pick several icons, each captioned with its own motion", async ({ page }) => {
  await page.goto("/");
  const picks = page.locator(".hero-picks").getByRole("button");
  expect(await picks.count()).toBeGreaterThanOrEqual(4);
  const caption = page.locator(".hero-motion");
  const first = await caption.innerText();
  await page.locator(".hero-picks").getByRole("button", { name: "Settings" }).click();
  await expect(caption).toContainText("settings");
  await expect(caption).not.toHaveText(first);
  await expect(page.getByRole("img", { name: "Settings icon" })).toBeVisible();
});

test("every wall tile names what its icon's motion does", async ({ page }) => {
  await page.goto("/");
  const tiles = page.locator(".icon-wall a");
  const count = await tiles.count();
  expect(count).toBeGreaterThanOrEqual(12);
  for (let i = 0; i < count; i++) {
    // "<name>: <a sentence about its motion> Open in the editor" (a line may end in ? or !)
    expect(await tiles.nth(i).getAttribute("aria-label")).toMatch(/^[a-z-]+: [A-Z][^]*[.?!] Open in the editor$/);
  }
});

test("the motion-tuning slot shows one authored motion at three intensities", async ({ page }) => {
  await page.goto("/");
  const slot = page.locator("#motion-tuning");
  await expect(slot.getByRole("heading", { level: 2 })).toBeVisible();
  await expect(slot.getByRole("img", { name: /icon, intensity/ })).toHaveCount(3);
  await expect(slot.getByRole("link", { name: /in the editor/ })).toHaveAttribute("href", /^\/icons\/[a-z-]+$/);
});

for (const theme of ["light", "dark"] as const) {
  test(`the landing's icons stand out from the page in the ${theme} theme`, async ({ page }) => {
    await page.addInitScript((t) => localStorage.setItem("quiver-theme", t), theme);
    await page.goto("/");
    await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
    for (const icon of [page.locator(".hero-icon"), page.locator(".wall-icon").first(), page.locator(".showcase-icon").first()]) {
      const [stroke, background] = await icon.evaluate((svg) => [
        getComputedStyle(svg).color,
        getComputedStyle(document.body).backgroundColor,
      ]);
      expect(stroke).not.toBe(background);
    }
  });
}

test("the landing states the library size and its categories", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("list", { name: "What you get" })).toContainText("300 original animated icons");
  await expect(page.locator("#motion")).toContainText("300 icons in 15 categories");
});
