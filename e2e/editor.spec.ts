import { expect, test } from "@playwright/test";

test.use({ permissions: ["clipboard-read", "clipboard-write"] });

test("tuning a dial updates the URL and the code, and the code copies", async ({ page }) => {
  await page.goto("/icons/bell?mode=normal");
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

  await codePanel.getByRole("tab", { name: "Manual" }).click();
  await codePanel.getByRole("button", { name: "Copy bell.tsx" }).click();
  await expect(codePanel.getByRole("button", { name: "Copied bell.tsx" })).toBeVisible();
  const copied = await page.evaluate(() => navigator.clipboard.readText());
  expect(copied).toBe(await code.innerText());
  expect(copied).toContain("export const BellConfig");
});

test("the default config installs by name through the @quiver-svg namespace", async ({ page, baseURL }) => {
  await page.goto("/icons/bell");
  const cli = page.getByRole("region", { name: "Code" }).getByRole("tabpanel", { name: "CLI" });
  // Without NEXT_PUBLIC_SITE_URL the template points at the page's own origin.
  await expect(cli.getByLabel("Registry setup command", { exact: true })).toHaveText(
    `npx shadcn@latest registry add @quiver-svg=${baseURL}/r/{name}.json`,
  );
  await expect(cli.getByLabel("Install command", { exact: true })).toHaveText("npx shadcn@latest add @quiver-svg/bell");
  await expect(cli.getByLabel("components.json registries entry", { exact: true })).toContainText(`"@quiver-svg": "${baseURL}/r/{name}.json"`);
});

test("a tuned config installs from its direct URL and follows the package manager", async ({ page, baseURL }) => {
  await page.goto("/icons/bell?trigger=loop");
  const codePanel = page.getByRole("region", { name: "Code" });
  const cli = codePanel.getByRole("tabpanel", { name: "CLI" });
  const command = cli.getByLabel("Install command", { exact: true });
  await expect(command).toHaveText(`npx shadcn@latest add "${baseURL}/r/bell.json?trigger=loop"`);
  await expect(cli.getByLabel("Registry setup command", { exact: true })).toHaveCount(0);

  await cli.getByRole("button", { name: "pnpm" }).click();
  await expect(command).toHaveText(/^pnpm dlx shadcn@latest add "/);
  await cli.getByRole("button", { name: "Copy install command" }).click();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(await command.innerText());

  // One choice for the whole page: the manual install uses it too, and it is remembered.
  await codePanel.getByRole("tab", { name: "Manual" }).click();
  const manual = codePanel.getByRole("tabpanel", { name: "Manual" });
  await expect(manual.locator("pre code").first()).toHaveText("pnpm add motion");
  await page.reload();
  await expect(codePanel.getByRole("tabpanel", { name: "CLI" }).getByLabel("Install command", { exact: true })).toHaveText(
    /^pnpm dlx /,
  );
});

test("the install tabs work from the keyboard, and the long file folds", async ({ page }) => {
  await page.goto("/icons/bell");
  const codePanel = page.getByRole("region", { name: "Code" });
  await codePanel.getByRole("tab", { name: "CLI" }).focus();
  await page.keyboard.press("ArrowRight");
  const manualTab = codePanel.getByRole("tab", { name: "Manual" });
  await expect(manualTab).toBeFocused();
  await expect(manualTab).toHaveAttribute("aria-selected", "true");

  const manual = codePanel.getByRole("tabpanel", { name: "Manual" });
  const file = manual.locator('pre[aria-busy="false"]');
  const unfold = manual.getByRole("button", { name: /^Show all \d+ lines$/ });
  const folded = (await file.boundingBox())!.height;
  await unfold.click();
  await expect(manual.getByRole("button", { name: "Fold the file" })).toHaveAttribute("aria-expanded", "true");
  expect((await file.boundingBox())!.height).toBeGreaterThan(folded * 3);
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

test("layers are added up to three, removed, and round-trip through the URL", async ({ page }) => {
  const draw = "draw_parts_0.08_after_0_0_0_t_0.5_0.22_1_0.36_1";
  const rotate = "rotate_whole_0_together_0_0_0_s_0.3_0.5";
  const pop = "pop_whole_0_after_0.2_0_0_s_0.4_0.3";
  const controls = page.getByRole("complementary", { name: "Controls" });
  const code = page.getByRole("region", { name: "Code" }).locator('pre[aria-busy="false"] code');
  const addLayer = controls.getByRole("button", { name: "Add layer" });
  // Rebuilding the panel's folders must not trip DialKit up, even recoverably.
  const errors: Error[] = [];
  page.on("pageerror", (error) => errors.push(error));

  await page.goto(`/icons/bell?layer=${draw}&layer=${rotate}`);
  await expect(code).toContainText('preset: "rotate"');
  await expect(controls.getByText("Layer 2", { exact: true })).toBeVisible();

  await addLayer.click();
  await expect(controls.getByText("Layer 3", { exact: true })).toBeVisible();
  // The cap: no fourth layer.
  await expect(addLayer).toHaveCount(0);
  await expect(page).toHaveURL(new RegExp(`\\?layer=${draw}&layer=${rotate}&layer=pop_whole_`));

  await page.goto(`/icons/bell?layer=${draw}&layer=${rotate}&layer=${pop}`);
  await expect(code).toContainText("delay: 0.2");
  await expect(addLayer).toHaveCount(0);

  await controls.getByRole("button", { name: "Remove layer 2" }).click();
  await expect(page).toHaveURL(new RegExp(`\\?layer=${draw}&layer=${pop}$`));
  await expect(code).not.toContainText('preset: "rotate"');
  await expect(controls.getByText("Layer 3", { exact: true })).toHaveCount(0);

  await page.reload();
  await expect(code).toContainText('preset: "pop"');
  await expect(addLayer).toBeVisible();
  await expect(page).toHaveURL(new RegExp(`\\?layer=${draw}&layer=${pop}$`));
  expect(errors).toEqual([]);
});

test("a link outside the panel's ranges opens as the panel shows it", async ({ page }) => {
  await page.goto("/icons/bell?size=400&stroke=1.3");
  const controls = page.getByRole("complementary", { name: "Controls" });
  await expect(controls.getByRole("slider", { name: "Size" })).toHaveAttribute("aria-valuenow", "256");
  await expect(controls.getByRole("slider", { name: "Stroke Width" })).toHaveAttribute("aria-valuenow", "1.25");
  // The URL holds what the panel holds, so it re-shares exactly.
  await expect(page).toHaveURL(/\/icons\/bell\?size=256&stroke=1\.25$/);
});

test("the panel's Replay action replays the playground", async ({ page }) => {
  await page.goto("/icons/bell");
  const controls = page.getByRole("complementary", { name: "Controls" });
  const body = page.getByRole("img", { name: "bell" }).locator('[data-motion-part="body"]');
  // Hover trigger: nothing has played yet, so the bell hasn't swung.
  await expect(body).not.toHaveAttribute("style", /rotate\(/);
  await controls.getByRole("button", { name: "Replay" }).click();
  await expect(body).toHaveAttribute("style", /rotate\(/);

  // Normal's panel has it too.
  await page.goto("/icons/bell?mode=normal");
  const shape = page.getByRole("img", { name: "bell" }).locator("path").first();
  await expect(shape).not.toHaveAttribute("stroke-dasharray", /.+/);
  await controls.getByRole("button", { name: "Replay" }).click();
  await expect(shape).toHaveAttribute("stroke-dasharray", /.+/);
});

test("switching icon opens it with the default settings; Back restores the tuned one", async ({ page }) => {
  await page.goto("/icons/bell?trigger=loop&size=48");
  const size = page.getByRole("slider", { name: "Size" });
  const code = page.getByRole("region", { name: "Code" }).locator('pre[aria-busy="false"] code');
  await expect(size).toHaveAttribute("aria-valuenow", "48");

  const icons = page.getByRole("navigation", { name: "Icons" });
  await icons.getByRole("searchbox", { name: "Search icons" }).fill("bell-ring");
  await icons.getByRole("link", { name: "bell-ring", exact: true }).click();

  await expect(page).toHaveURL(/\/icons\/bell-ring$/);
  await expect(page.getByRole("img", { name: "bell-ring" })).toBeVisible();
  // Its default: the Custom tab, untuned.
  const modes = page.getByRole("complementary", { name: "Controls" }).getByRole("group", { name: "Animation" });
  await expect(modes.getByRole("button", { name: "Custom" })).toHaveAttribute("aria-pressed", "true");
  await expect(size).toHaveCount(0);
  await expect(code).toContainText("export const BellRingConfig");
  await expect(code).toContainText('trigger: "hover"');
  await expect(code).toContainText("choreography:");
  // Still default once the panel has settled: nothing is written to the URL.
  await page.waitForTimeout(300);
  await expect(page).toHaveURL(/\/icons\/bell-ring$/);

  await page.goBack();
  await expect(page).toHaveURL(/\/icons\/bell\?trigger=loop&size=48$/);
  await expect(size).toHaveAttribute("aria-valuenow", "48");
  await expect(code).toContainText('trigger: "loop"');
});

test("switching icon from the phone-width list opens it with the default settings", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/icons/bell?size=48");
  const size = page.getByRole("slider", { name: "Size" });
  await expect(size).toHaveAttribute("aria-valuenow", "48");

  await page.getByRole("button", { name: "Icons", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: "Icons" });
  await dialog.getByRole("searchbox", { name: "Search icons" }).fill("bell-ring");
  await dialog.getByRole("link", { name: "bell-ring", exact: true }).click();

  await expect(page).toHaveURL(/\/icons\/bell-ring$/);
  await expect(page.getByRole("group", { name: "Animation" }).getByRole("button", { name: "Custom" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await expect(size).toHaveCount(0);
});

test("Reset to default returns to the untuned Custom animation and clears the URL", async ({ page }) => {
  const draw = "draw_parts_0.2_after_0.5_2_1_t_0.8_0.22_1_0.36_1";
  const rotate = "rotate_whole_0_together_0_0_0_s_0.3_0.5";
  const errors: Error[] = [];
  page.on("pageerror", (error) => errors.push(error));
  await page.goto(`/icons/bell?trigger=loop&size=48&color=ff0000&layer=${draw}&layer=${rotate}`);
  const controls = page.getByRole("complementary", { name: "Controls" });
  const code = page.getByRole("region", { name: "Code" }).locator('pre[aria-busy="false"] code');
  await expect(controls.getByText("Layer 2", { exact: true })).toBeVisible();

  await controls.getByRole("button", { name: "Reset to default" }).click();

  await expect(page).toHaveURL(/\/icons\/bell$/);
  const modes = controls.getByRole("group", { name: "Animation" });
  await expect(modes.getByRole("button", { name: "Custom" })).toHaveAttribute("aria-pressed", "true");
  await expect(code).toContainText('trigger: "hover"');
  await expect(code).toContainText('color: "currentColor"');
  await expect(code).toContainText("choreography:");
  await expect(code).not.toContainText('preset: "rotate"');
  // Normal is back at the global default too.
  await modes.getByRole("button", { name: "Normal" }).click();
  await expect(page).toHaveURL(/\/icons\/bell\?mode=normal$/);
  await expect(controls.getByRole("slider", { name: "Size" })).toHaveAttribute("aria-valuenow", "24");
  await expect(controls.getByText("Layer 2", { exact: true })).toHaveCount(0);
  await expect(code).toContainText("stagger: 0.08");

  // The playground's own button does the same.
  await page.goto("/icons/bell?size=48");
  const playground = page.getByRole("region", { name: "Playground" });
  await playground.getByRole("button", { name: "Reset to default" }).click();
  await expect(page).toHaveURL(/\/icons\/bell$/);
  await expect(playground.getByRole("button", { name: "Reset to default" })).toBeDisabled();
  expect(errors).toEqual([]);
});

test("Reset layer restores only that layer", async ({ page }) => {
  const draw = "draw_parts_0.2_after_0.5_2_1_t_0.8_0.22_1_0.36_1";
  const rotate = "rotate_whole_0_together_0.3_0_0_s_0.3_0.5";
  const errors: Error[] = [];
  page.on("pageerror", (error) => errors.push(error));
  await page.goto(`/icons/bell?size=48&layer=${draw}&layer=${rotate}`);
  const controls = page.getByRole("complementary", { name: "Controls" });
  await expect(controls.getByText("Layer 2", { exact: true })).toBeVisible();

  // A later layer resets to what Add layer appends.
  await controls.getByRole("button", { name: "Reset layer 2" }).click();
  await expect(page).toHaveURL(
    new RegExp(`\\?size=48&layer=${draw}&layer=pop_whole_0_after_0_0_0_t_0\\.5_0\\.22_1_0\\.36_1$`),
  );

  // The first layer resets to the default layer; the size stays.
  await controls.getByRole("button", { name: "Reset layer 1" }).click();
  await expect(page).toHaveURL(
    /\?size=48&layer=draw_parts_0\.08_after_0_0_0_t_0\.5_0\.22_1_0\.36_1&layer=pop_whole_/,
  );
  await expect(controls.getByRole("slider", { name: "Size" })).toHaveAttribute("aria-valuenow", "48");
  expect(errors).toEqual([]);
});

// Tagged @dev: it also runs against `next dev` (see playwright.config.ts).
test("a shared link with several layers opens in one go, with no console error", { tag: "@dev" }, async ({ page }) => {
  const draw = "draw_parts_0.08_after_0_0_0_t_0.5_0.22_1_0.36_1";
  const rotate = "rotate_whole_0_together_0_0_0_s_0.3_0.5";
  const pop = "pop_whole_0_after_0.2_inf_1_s_0.4_0.3";
  // Any console error counts: React's dev-only warnings (flushSync from inside
  // a lifecycle; only the @dev run sees those) as well as DialKit tripping over
  // a control with no value.
  const errors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  page.on("pageerror", (error) => errors.push(error.message));

  await page.goto(`/icons/bell?trigger=loop&size=48&layer=${draw}&layer=${rotate}&layer=${pop}`);
  const controls = page.getByRole("complementary", { name: "Controls" });
  const code = page.getByRole("region", { name: "Code" }).locator('pre[aria-busy="false"] code');
  await expect(controls.getByText("Layer 3", { exact: true })).toBeVisible();
  await expect(controls.getByRole("slider", { name: "Size" })).toHaveAttribute("aria-valuenow", "48");
  await expect(code).toContainText('preset: "pop"');
  await expect(code).toContainText("repeat: Infinity");
  await expect(page).toHaveURL(new RegExp(`\\?trigger=loop&size=48&layer=${draw}&layer=${rotate}&layer=${pop}$`));

  // Panel actions still rebuild the folders cleanly.
  await controls.getByRole("button", { name: "Remove layer 2" }).click();
  await expect(controls.getByText("Layer 3", { exact: true })).toHaveCount(0);
  await controls.getByRole("button", { name: "Add layer" }).click();
  await expect(controls.getByText("Layer 3", { exact: true })).toBeVisible();
  await controls.getByRole("button", { name: "Reset to default" }).click();
  await expect(page).toHaveURL(/\/icons\/bell$/);
  await expect(controls.getByText("Layer 2", { exact: true })).toHaveCount(0);
  expect(errors).toEqual([]);
});

test("the panel has no versions UI", async ({ page }) => {
  await page.goto("/icons/bell");
  const controls = page.getByRole("complementary", { name: "Controls" });
  await expect(controls.getByRole("slider", { name: "Speed" })).toBeVisible();
  await expect(controls.getByRole("button", { name: "Copy parameters" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Save version" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: /^All versions/ })).toHaveCount(0);
  await expect(page.getByRole("listbox", { name: "Versions" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Versions" })).toHaveCount(0);
});

test("at the largest zoom a big icon is never cropped, even as pop and pulse overshoot", async ({ page }) => {
  // Looping on a full-bounce spring: the most a pop or pulse carries the icon past its box.
  const pop = "pop_whole_0_together_0_inf_0_s_1_0.6";
  const pulse = "pulse_whole_0_together_0_inf_0_s_1_0.6";
  await page.goto(`/icons/bell?trigger=loop&size=256&layer=${pop}&layer=${pulse}`);
  await page.getByRole("group", { name: "Preview zoom" }).getByRole("button", { name: "4×" }).click();
  const icon = page.getByRole("region", { name: "Playground" }).getByRole("img", { name: "bell" });
  await expect(icon).toBeVisible();

  // Every frame for a second and a half, the drawn shapes stay inside the
  // stage that clips them (the zoom wrapper's parent).
  const overflow = await icon.evaluate(async (svg) => {
    const stage = svg.parentElement!.parentElement!.getBoundingClientRect();
    let worst = -Infinity;
    const until = performance.now() + 1500;
    while (performance.now() < until) {
      await new Promise(requestAnimationFrame);
      for (const shape of svg.querySelectorAll("path, circle, rect, line, polyline, polygon, ellipse")) {
        const box = shape.getBoundingClientRect();
        if (!box.width && !box.height) continue;
        worst = Math.max(
          worst,
          stage.left - box.left,
          stage.top - box.top,
          box.right - stage.right,
          box.bottom - stage.bottom,
        );
      }
    }
    return worst;
  });
  expect(overflow).toBeLessThanOrEqual(0);
  // The caption says the zoom was held back rather than claiming 4×.
  await expect(page.getByText(/4× would crop/)).toBeVisible();
});
