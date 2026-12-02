import { expect, test } from "@playwright/test";

test("the docs show the one-time @quiver-svg setup and installing icons by name", async ({ page, baseURL }) => {
  await page.goto("/docs");
  const install = page.locator("#install");
  await expect(install.getByLabel("Registry setup command", { exact: true })).toHaveText(
    `npx shadcn@latest registry add @quiver-svg=${baseURL}/r/{name}.json`,
  );
  await expect(install.getByLabel("components.json registries entry", { exact: true })).toContainText(
    `"@quiver-svg": "${baseURL}/r/{name}.json"`,
  );
  await expect(install.getByLabel("Install command", { exact: true })).toHaveText(
    "npx shadcn@latest add @quiver-svg/bell",
  );
  await expect(install.getByLabel("Tuned install command", { exact: true })).toHaveText(
    /^npx shadcn@latest add ".+\/r\/bell\.json\?trigger=mount&loop=1"$/,
  );
  await expect(page.locator('a[href*="github.com"]')).toHaveCount(0);
});

test("the docs describe the product it is: no retired words", async ({ page }) => {
  await page.goto("/docs");
  // The icon list names the `layers` icon on a line of its own; that's a catalog
  // name, not the old product's word.
  const text = (await page.locator("main").innerText()).replace(/^layers$/gm, "");
  expect(text).not.toMatch(/lucide|layer|preset|tier|famil|fallback|\bmodes?\b/i);
});

test("the docs cover the icons, the dials, Loop and configuration links", async ({ page }) => {
  await page.goto("/docs");
  for (const title of ["Icons and motion", "The dials", "Loop", "Configuration links"]) {
    await expect(page.getByRole("heading", { level: 2, name: title })).toBeVisible();
  }
  // Every icon is listed with what its motion does.
  const icons = page.locator("#icons");
  await expect(icons.locator("dt", { hasText: /^bell$/ })).toBeVisible();
  await expect(icons.locator("dt", { hasText: /^settings$/ })).toBeVisible();

  const dials = page.locator("#dials");
  for (const dial of ["Trigger", "Duration", "Intensity", "Loop", "Size", "Stroke width", "Colour", "Replay", "Reset"]) {
    await expect(dials.locator("dt", { hasText: new RegExp(`^${dial}$`) })).toBeVisible();
  }

  const loop = page.locator("#loop");
  for (const setting of ["Off", "On", "Infinite"]) {
    await expect(loop.locator("dt", { hasText: new RegExp(`^${setting}`) })).toBeVisible();
  }
  await expect(loop.locator("pre")).toContainText('loop="infinite"');
});

test("the docs' example configuration link opens the editor tuned", async ({ page }) => {
  await page.goto("/docs");
  const link = page.locator("#urls").getByRole("link", { name: /\/icons\/bell\?/ });
  await expect(link).toHaveAttribute("href", "/icons/bell?trigger=mount&loop=infinite&duration=0.6");
  await link.click();
  await expect(page).toHaveURL(/\/icons\/bell\?trigger=mount&loop=infinite&duration=0\.6$/);
  const controls = page.getByRole("complementary", { name: "Controls" });
  await expect(controls).toContainText("Infinite");
  await expect(controls).toContainText("0.60");
});

test("the docs state the icon count and every category", async ({ page }) => {
  await page.goto("/docs");
  await expect(page.locator("#icons")).toContainText(
    "The library has 300 icons in 15 categories: Arrows, Interface, Communication, Files, Media, Commerce, Finance, Devices, Weather, Charts, Security, People, Maps, Time and Development.",
  );
});
