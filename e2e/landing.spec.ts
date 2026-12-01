import { expect, test } from "@playwright/test";

// The landing page's live demos: the walkthrough's install command follows
// the picks, and the page never scrolls sideways.

test("the walkthrough's install command follows the trigger you pick", async ({ page }) => {
  await page.goto("/");
  const walkthrough = page.locator("#how-it-works");
  const command = walkthrough.getByLabel("Install command");
  // The icon's own defaults install by its namespaced name.
  await expect(walkthrough.getByRole("group", { name: "Icon" }).getByRole("button", { name: "bell" })).toHaveAttribute(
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
  const cli = page.getByRole("region", { name: "Code" }).getByRole("tabpanel", { name: "CLI" });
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
