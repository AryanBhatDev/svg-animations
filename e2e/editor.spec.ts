import { expect, test } from "@playwright/test";

test.use({ permissions: ["clipboard-read", "clipboard-write"] });

test("tuning a dial updates the URL and the code, and the code copies", async ({ page }) => {
  await page.goto("/icons/bell");
  const codePanel = page.getByRole("region", { name: "Code" });
  // The generated component (not the install/usage snippets), once current.
  const code = codePanel.locator('pre[aria-busy="false"] code');
  await expect(code).toContainText("size: 24");

  const historyLength = () => page.evaluate(() => history.length);
  const entries = await historyLength();
  const size = page.getByRole("slider", { name: "Size" });
  await size.focus();
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowLeft");
  await expect(size).toHaveAttribute("aria-valuenow", "25");

  // Written in place: no navigation, no history entry per change.
  await expect(page).toHaveURL(/\/icons\/bell\?size=25$/);
  expect(await historyLength()).toBe(entries);
  await expect(code).toContainText("size: 25");

  await codePanel.getByRole("button", { name: "Copy Bell.tsx" }).click();
  await expect(codePanel.getByRole("button", { name: "Copied Bell.tsx" })).toBeVisible();
  const copied = await page.evaluate(() => navigator.clipboard.readText());
  expect(copied).toBe(await code.innerText());
  expect(copied).toContain("export const BellConfig");
});

test("a shared link reproduces its config, and survives a refresh", async ({ page }) => {
  await page.goto("/icons/bell?trigger=loop&size=48&color=ff0000");
  const code = page.getByRole("region", { name: "Code" }).locator('pre[aria-busy="false"] code');
  const size = page.getByRole("slider", { name: "Size" });

  for (let i = 0; i < 2; i++) {
    await expect(size).toHaveAttribute("aria-valuenow", "48");
    await expect(code).toContainText('trigger: "loop"');
    await expect(code).toContainText("size: 48");
    await expect(code).toContainText('color: "#ff0000"');
    await expect(page.getByRole("img", { name: "bell" })).toHaveAttribute("width", "48");
    await expect(page).toHaveURL(/\?trigger=loop&size=48&color=ff0000$/);
    await page.reload();
  }
});
