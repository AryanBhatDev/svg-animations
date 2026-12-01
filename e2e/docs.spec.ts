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
