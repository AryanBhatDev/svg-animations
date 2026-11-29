import { expect, test } from "@playwright/test";

// The landing page's live demos: the walkthrough's install command follows
// the picks, and the page never scrolls sideways.

test("the walkthrough's install command follows the icon and motion you pick", async ({ page }) => {
  await page.goto("/");
  const walkthrough = page.locator("#how-it-works");
  const command = walkthrough.getByLabel("Install command");
  // Draw on hover is the default config, so it installs by its namespaced name.
  await expect(command).toContainText(/shadcn@latest add @quiver-svg\/bell-ring$/);

  await walkthrough.getByRole("button", { name: "rocket" }).click();
  await walkthrough.getByRole("group", { name: "Trigger" }).getByRole("button", { name: "Loop" }).click();
  await expect(command).toContainText(/shadcn@latest add "\S+\/r\/rocket\.json\?\S*trigger=loop\S*"/);

  await walkthrough.getByRole("group", { name: "Package manager" }).getByRole("button", { name: "pnpm" }).click();
  await expect(command).toContainText(/^\$?\s*pnpm dlx shadcn@latest add/);
});

test("the walkthrough's manual tab shows the generated component", async ({ page }) => {
  await page.goto("/");
  const walkthrough = page.locator("#how-it-works");
  await walkthrough.getByRole("group", { name: "How to install" }).getByRole("button", { name: "Manual" }).click();
  await expect(walkthrough.getByLabel("BellRing.tsx, the generated component")).toContainText(
    "export const BellRing = forwardRef",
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
