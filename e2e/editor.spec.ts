import { expect, type Page, test } from "@playwright/test";

test.use({ permissions: ["clipboard-read", "clipboard-write"] });

const controls = (page: Page) => page.getByRole("complementary", { name: "Controls" });
/** The generated component (not the install/usage snippets), once current. */
const generated = (page: Page) => page.getByRole("region", { name: "Code", exact: true }).locator('pre[aria-busy="false"] code');
/**
 * Unfolds the generated component file: folded, it renders only its first
 * lines (site rule 15). (The Manual tab may be hidden; the click still works.)
 */
async function unfold(page: Page) {
  const show = page
    .getByRole("region", { name: "Code", exact: true })
    .getByRole("button", { name: /^Show all \d+ lines$/, includeHidden: true });
  await show.waitFor({ state: "attached" });
  await show.dispatchEvent("click");
}
/** The URL's query as a plain object. */
const query = (page: Page) => Object.fromEntries(new URL(page.url()).searchParams);

/** The Loop dial: a select showing Off, On or Infinite. */
const loopDial = (page: Page) => controls(page).getByRole("button", { name: /^Loop/ });

/** The Easing dial: a select showing Authored or Custom. */
const easingDial = (page: Page) => controls(page).getByRole("button", { name: /^Easing/ });

/** The visible sliders' names, in panel order. */
const sliderNames = async (page: Page) =>
  controls(page)
    .getByRole("slider")
    .evaluateAll((sliders) => sliders.map((slider) => slider.getAttribute("aria-label")));

const BELL_SLIDERS = ["Duration", "Delay", "Intensity", "Size", "Stroke Width"];

/** Picks a value from one of the panel's selects (Trigger, Loop). */
async function choose(page: Page, select: string, option: string) {
  await controls(page).getByRole("button", { name: new RegExp(`^${select}`) }).click();
  await page.getByRole("listbox", { name: select }).getByRole("option", { name: option, exact: true }).click();
}

/** Collects console errors and uncaught page errors. */
function watchErrors(page: Page) {
  const errors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  page.on("pageerror", (error) => errors.push(error.message));
  return errors;
}

// Tagged @dev: it also runs against `next dev` (see playwright.config.ts).
test("bell's editor shows one panel with only bell's dials", { tag: "@dev" }, async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/icons/bell");
  const panel = controls(page);

  await expect(panel.getByRole("button", { name: /^Trigger/ })).toBeVisible();
  await expect(sliderNames(page)).resolves.toEqual(BELL_SLIDERS);
  await expect(easingDial(page)).toContainText("Authored");
  await expect(loopDial(page)).toBeVisible();
  await expect(panel.getByRole("button", { name: "Colour" })).toBeVisible();
  await expect(panel.getByRole("button", { name: "Replay" })).toBeVisible();
  await expect(panel.getByRole("button", { name: "Reset to default" })).toBeVisible();

  // No Custom | Normal tabs, no layers, no versions.
  await expect(page.getByRole("group", { name: "Animation" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Custom" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Normal" })).toHaveCount(0);
  await expect(panel.getByText(/^Layer \d/)).toHaveCount(0);
  await expect(panel.getByRole("button", { name: "Add layer" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Save version" })).toHaveCount(0);

  // The untuned defaults: nothing in the URL.
  await unfold(page);
  await expect(generated(page)).toContainText("export const BellIconConfig");
  await expect(page).toHaveURL(/\/icons\/bell$/);
  expect(errors).toEqual([]);
});

test("tuning a dial updates the URL in place and the code, and the code copies", async ({ page }) => {
  await page.goto("/icons/bell");
  const codePanel = page.getByRole("region", { name: "Code", exact: true });
  await unfold(page);
  const code = generated(page);
  await expect(code).toContainText("size: 24");

  const historyLength = () => page.evaluate(() => history.length);
  const entries = await historyLength();
  const size = controls(page).getByRole("slider", { name: "Size" });
  await size.focus();
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowLeft");
  await expect(size).toHaveAttribute("aria-valuenow", "25");

  // Written in place: no navigation, no history entry per change.
  await expect(page).toHaveURL(/\/icons\/bell\?size=25$/);
  expect(await historyLength()).toBe(entries);
  await expect(code).toContainText("size: 25");

  await choose(page, "Loop", "On");
  await expect(page).toHaveURL(/\/icons\/bell\?loop=1&size=25$/);
  await expect(code).toContainText("loop: true");

  await codePanel.getByRole("tab", { name: "Manual" }).click();
  await codePanel.getByRole("button", { name: "Copy bell.tsx" }).click();
  await expect(codePanel.getByRole("button", { name: "Copied bell.tsx" })).toBeVisible();
  const copied = await page.evaluate(() => navigator.clipboard.readText());
  expect(copied).toBe(await code.innerText());
  expect(copied).toContain("export const BellIcon = forwardRef");
  expect(copied).toContain("size: 25");
});

test("Reset to default restores bell's defaults and clears the URL", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/icons/bell?duration=1.2&loop=1&size=48&color=ff0000");
  const panel = controls(page);
  await unfold(page);
  const code = generated(page);
  await expect(panel.getByRole("slider", { name: "Size" })).toHaveAttribute("aria-valuenow", "48");

  await panel.getByRole("button", { name: "Reset to default" }).click();

  await expect(page).toHaveURL(/\/icons\/bell$/);
  await expect(panel.getByRole("slider", { name: "Size" })).toHaveAttribute("aria-valuenow", "24");
  await expect(panel.getByRole("slider", { name: "Duration" })).toHaveAttribute("aria-valuenow", "0.86");
  await expect(loopDial(page)).toContainText("Off");
  await expect(controls(page).getByRole("button", { name: /^Trigger/ })).toContainText("Mount");
  await expect(code).toContainText('trigger: "mount"');
  await expect(code).toContainText("loop: false");
  await expect(code).toContainText('color: "currentColor"');

  // The playground's own button does the same, and is disabled at the defaults.
  await page.goto("/icons/bell?size=48");
  const playground = page.getByRole("region", { name: "Playground" });
  await playground.getByRole("button", { name: "Reset to default" }).click();
  await expect(page).toHaveURL(/\/icons\/bell$/);
  await expect(playground.getByRole("button", { name: "Reset to default" })).toBeDisabled();
  expect(errors).toEqual([]);
});

test("the panel's Replay rings the playground's bell", async ({ page }) => {
  await page.goto("/icons/bell");
  const body = page.getByRole("region", { name: "Playground" }).getByRole("img", { name: "bell", exact: true }).locator('[data-part="body"]');
  await expect(body).toHaveCount(1);
  // Mount trigger: the bell rings once as the editor opens, then rests.
  await expect(body).toHaveAttribute("style", /rotate\(0deg\)|^((?!rotate).)*$/);
  // The largest swing over the next 1.5 s, sampled every frame.
  const peak = body.evaluate(async (el) => {
    let peak = 0;
    const until = performance.now() + 1500;
    while (performance.now() < until) {
      await new Promise(requestAnimationFrame);
      const transform = getComputedStyle(el).transform;
      const m = transform === "none" ? new DOMMatrix() : new DOMMatrix(transform);
      peak = Math.max(peak, Math.abs((Math.atan2(m.b, m.a) * 180) / Math.PI));
    }
    return peak;
  });
  await controls(page).getByRole("button", { name: "Replay" }).click();
  expect(await peak).toBeGreaterThan(5);
  await expect(body).toHaveAttribute("style", /rotate\(0deg\)|^((?!rotate).)*$/);
});

test("a shared link opens with its values in the panel, and survives a refresh", async ({ page }) => {
  await page.goto("/icons/bell?duration=1.2&loop=1&color=ff0000");
  const panel = controls(page);
  const code = generated(page);

  for (let i = 0; i < 2; i++) {
    await unfold(page);
    await expect(panel.getByRole("slider", { name: "Duration" })).toHaveAttribute("aria-valuenow", "1.2");
    await expect(loopDial(page)).toContainText("On");
    await expect(panel.getByRole("radiogroup", { name: "Use Custom Color" }).getByRole("radio", { name: "On" })).toBeChecked();
    await expect(code).toContainText("duration: 1.2");
    await expect(code).toContainText("loop: true");
    await expect(code).toContainText('color: "#ff0000"');
    await expect(page.getByRole("region", { name: "Playground" }).getByRole("img", { name: "bell", exact: true })).toHaveAttribute(
      "stroke",
      "#ff0000",
    );
    await expect.poll(() => query(page)).toEqual({ duration: "1.2", loop: "1", color: "ff0000" });
    await page.reload();
  }
});

test("Loop Infinite: the URL and code carry it, and the bell rings on after the hover ends", async ({ page }) => {
  await page.goto("/icons/bell");
  await expect(loopDial(page)).toContainText("Off");
  // Mount is the default trigger; a hover loop is a tuning, so the URL carries it.
  await choose(page, "Trigger", "Hover");
  await choose(page, "Loop", "Infinite");
  await expect(loopDial(page)).toContainText("Infinite");
  await expect(page).toHaveURL(/\/icons\/bell\?trigger=hover&loop=infinite$/);
  await unfold(page);
  await expect(generated(page)).toContainText('loop: "infinite"');

  const bell = page.getByRole("region", { name: "Playground" }).getByRole("img", { name: "bell", exact: true });
  await bell.hover();
  await page.mouse.move(0, 0);
  // Well past one ring and its would-be rest beat, it still swings.
  const swings = await bell.locator('[data-part="body"]').evaluate(async (el) => {
    const angles: number[] = [];
    await new Promise((resolve) => setTimeout(resolve, 1200));
    const until = performance.now() + 1500;
    while (performance.now() < until) {
      await new Promise(requestAnimationFrame);
      const transform = getComputedStyle(el).transform;
      const m = transform === "none" ? new DOMMatrix() : new DOMMatrix(transform);
      angles.push(Math.abs((Math.atan2(m.b, m.a) * 180) / Math.PI));
    }
    return angles;
  });
  expect(Math.max(...swings)).toBeGreaterThan(5);

  // A reload keeps it; the old loop=1 still opens as On.
  await page.reload();
  await expect(loopDial(page)).toContainText("Infinite");
  await page.goto("/icons/bell?loop=1");
  await expect(loopDial(page)).toContainText("On");
});

for (const theme of ["light", "dark"] as const) {
  test(`the Trigger list is a solid surface in the ${theme} theme, and picks a trigger`, async ({ page }) => {
    await page.addInitScript((t) => localStorage.setItem("quiver-theme", t), theme);
    await page.goto("/icons/bell");
    await controls(page).getByRole("button", { name: /^Trigger/ }).click();
    const list = page.getByRole("listbox", { name: "Trigger" });
    await expect(list).toBeVisible();
    const paint = await list.evaluate((el) => {
      const probe = document.createElement("canvas").getContext("2d")!;
      probe.fillStyle = getComputedStyle(el).backgroundColor;
      probe.fillRect(0, 0, 1, 1);
      return Array.from(probe.getImageData(0, 0, 1, 1).data);
    });
    // Fully opaque: nothing behind the list shows through it.
    expect(paint[3]).toBe(255);
    await expect(list.getByRole("option")).toHaveText(["Hover", "Click", "In view", "Mount", "Manual"]);
    await list.getByRole("option", { name: "Click", exact: true }).click();
    await expect(list).toHaveCount(0);
    await expect(page).toHaveURL(/\/icons\/bell\?trigger=click$/);
  });
}

test.describe("with reduced motion", () => {
  test.use({ reducedMotion: "reduce" });

  test("the Trigger list opens without moving: it only fades", async ({ page }) => {
    await page.goto("/icons/bell");
    await controls(page).getByRole("button", { name: /^Trigger/ }).click();
    const transforms = await page.evaluate(async () => {
      const seen: string[] = [];
      const until = performance.now() + 300;
      while (performance.now() < until) {
        const list = document.querySelector(".dialkit-select-dropdown");
        if (list) {
          // DOMMatrix exists only in the page, so judge each frame here.
          const transform = getComputedStyle(list).transform;
          seen.push(transform === "none" || new DOMMatrix(transform).isIdentity ? "identity" : transform);
        }
        await new Promise(requestAnimationFrame);
      }
      return seen;
    });
    expect(transforms.length).toBeGreaterThan(0);
    for (const transform of transforms) expect(transform).toBe("identity");
  });
});

test("a link outside bell's ranges opens as the panel shows it", async ({ page }) => {
  await page.goto("/icons/bell?size=400&stroke=1.3&intensity=9");
  const panel = controls(page);
  await expect(panel.getByRole("slider", { name: "Size" })).toHaveAttribute("aria-valuenow", "128");
  await expect(panel.getByRole("slider", { name: "Stroke Width" })).toHaveAttribute("aria-valuenow", "1.25");
  await expect(panel.getByRole("slider", { name: "Intensity" })).toHaveAttribute("aria-valuenow", "1.5");
  // The URL holds what the panel holds, so it re-shares exactly.
  await expect.poll(() => query(page)).toEqual({ intensity: "1.5", size: "128", stroke: "1.25" });
});

test("settings never carry over: opening bell afresh after tuning shows its defaults", async ({ page }) => {
  await page.goto("/icons/bell");
  const size = controls(page).getByRole("slider", { name: "Size" });
  await size.focus();
  await page.keyboard.press("ArrowRight");
  await expect(page).toHaveURL(/\/icons\/bell\?size=25$/);

  // A fresh load of the icon starts from its defaults: nothing is stored.
  await page.goto("/icons/bell");
  await expect(size).toHaveAttribute("aria-valuenow", "24");
  await unfold(page);
  await expect(generated(page)).toContainText("size: 24");
  // Still default once the panel has settled: nothing is written to the URL.
  await page.waitForTimeout(300);
  await expect(page).toHaveURL(/\/icons\/bell$/);
});

test("Back to a tuned editor restores its tuning", async ({ page }) => {
  await page.goto("/icons/bell?size=48");
  const size = controls(page).getByRole("slider", { name: "Size" });
  await expect(size).toHaveAttribute("aria-valuenow", "48");
  await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Docs" }).click();
  await expect(page).toHaveURL(/\/docs$/);
  await page.goBack();
  await expect(page).toHaveURL(/\/icons\/bell\?size=48$/);
  await expect(size).toHaveAttribute("aria-valuenow", "48");
});

test("a link back to a tuned editor opens it afresh at the link's config", async ({ page }) => {
  await page.goto("/icons/bell?size=48");
  const size = controls(page).getByRole("slider", { name: "Size" });
  await expect(size).toHaveAttribute("aria-valuenow", "48");
  await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Docs" }).click();
  await expect(page).toHaveURL(/\/docs$/);

  // A client-side <Link> to bell's editor (no query): a new visit, not Back.
  await page.getByRole("link", { name: "bell editor", exact: true }).click();
  await expect(page).toHaveURL(/\/icons\/bell$/);
  await expect(size).toHaveAttribute("aria-valuenow", "24");
  await unfold(page);
  await expect(generated(page)).toContainText("size: 24");
  // The old tuning is never written back to the URL.
  await page.waitForTimeout(300);
  await expect(page).toHaveURL(/\/icons\/bell$/);
});

test("the default config installs by name through the @quiver-svg namespace", async ({ page, baseURL }) => {
  await page.goto("/icons/bell");
  const cli = page.getByRole("region", { name: "Code", exact: true }).getByRole("tabpanel", { name: "CLI" });
  // Without NEXT_PUBLIC_SITE_URL the template points at the page's own origin.
  await expect(cli.getByLabel("Registry setup command", { exact: true })).toHaveText(
    `npx shadcn@latest registry add @quiver-svg=${baseURL}/r/{name}.json`,
  );
  await expect(cli.getByLabel("Install command", { exact: true })).toHaveText("npx shadcn@latest add @quiver-svg/bell");
  await expect(cli.getByLabel("components.json registries entry", { exact: true })).toContainText(
    `"@quiver-svg": "${baseURL}/r/{name}.json"`,
  );
});

test("a tuned config installs from its direct URL and follows the package manager", async ({ page, baseURL }) => {
  await page.goto("/icons/bell?trigger=click");
  const codePanel = page.getByRole("region", { name: "Code", exact: true });
  const cli = codePanel.getByRole("tabpanel", { name: "CLI" });
  const command = cli.getByLabel("Install command", { exact: true });
  await expect(command).toHaveText(`npx shadcn@latest add "${baseURL}/r/bell.json?trigger=click"`);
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

test("the install tabs work from the keyboard, the file switches language, and the long file folds", async ({ page }) => {
  await page.goto("/icons/bell");
  const codePanel = page.getByRole("region", { name: "Code", exact: true });
  await codePanel.getByRole("tab", { name: "CLI" }).focus();
  await page.keyboard.press("ArrowRight");
  const manualTab = codePanel.getByRole("tab", { name: "Manual" });
  await expect(manualTab).toBeFocused();
  await expect(manualTab).toHaveAttribute("aria-selected", "true");

  const manual = codePanel.getByRole("tabpanel", { name: "Manual" });
  await expect(manual.getByRole("button", { name: "Copy bell.tsx" })).toBeVisible();

  const file = manual.locator('pre[aria-busy="false"]');
  const unfold = manual.getByRole("button", { name: /^Show all \d+ lines$/ });
  const folded = (await file.boundingBox())!.height;
  await unfold.click();
  await expect(manual.getByRole("button", { name: "Fold the file" })).toHaveAttribute("aria-expanded", "true");
  expect((await file.boundingBox())!.height).toBeGreaterThan(folded * 3);

  // Unfolded, the whole file switches language.
  await manual.getByRole("button", { name: "JavaScript" }).click();
  await expect(manual.getByRole("button", { name: "Copy bell.jsx" })).toBeVisible();
  await expect(generated(page)).not.toContainText(": IconConfig");
  await manual.getByRole("button", { name: "TypeScript" }).click();
  await expect(generated(page)).toContainText(": IconConfig");
});

test("at the largest zoom a big ringing bell is never cropped", async ({ page }) => {
  await page.goto("/icons/bell?trigger=mount&loop=1&intensity=1.5&size=128");
  await page.getByRole("group", { name: "Preview zoom" }).getByRole("button", { name: "4×" }).click();
  const icon = page.getByRole("region", { name: "Playground" }).getByRole("img", { name: "bell", exact: true });
  await expect(icon).toBeVisible();

  // Every frame for a second and a half, the drawn shapes stay inside the
  // stage that clips them (the zoom wrapper's parent).
  const overflow = await icon.evaluate(async (svg) => {
    const stage = svg.parentElement!.parentElement!.getBoundingClientRect();
    let worst = -Infinity;
    const until = performance.now() + 1500;
    while (performance.now() < until) {
      await new Promise(requestAnimationFrame);
      for (const shape of svg.querySelectorAll("path, circle, line, polyline, polygon, ellipse")) {
        const box = shape.getBoundingClientRect();
        if (!box.width && !box.height) continue;
        worst = Math.max(worst, stage.left - box.left, stage.top - box.top, box.right - stage.right, box.bottom - stage.bottom);
      }
    }
    return worst;
  });
  expect(overflow).toBeLessThanOrEqual(0);
});

// ---------------------------------------------------------------- Timing

/** The Custom easing's curve (DialKit's transition control): its graph, Type and typed coordinates. */
const curveGraph = (page: Page) => controls(page).locator(".dialkit-easing-curve");
const bezierField = (page: Page) => controls(page).getByRole("textbox", { name: "Bézier coordinates" });
const curveType = (page: Page, type: "Easing" | "Time" | "Physics") =>
  controls(page).locator(".dialkit-segmented-button", { hasText: new RegExp(`^${type}$`) });

test("each icon shows only its own dials: bell, a turn (settings), a zero-overshoot arrow", async ({ page }) => {
  const kinds = [
    { name: "bell", sliders: BELL_SLIDERS, bounce: true },
    { name: "settings", sliders: ["Duration", "Delay", "Size", "Stroke Width"], bounce: true },
    { name: "arrow-right", sliders: BELL_SLIDERS, bounce: false },
  ];
  for (const kind of kinds) {
    await page.goto(`/icons/${kind.name}`);
    const panel = controls(page);
    await expect(easingDial(page)).toContainText("Authored");
    await expect.poll(() => sliderNames(page)).toEqual(kind.sliders);
    await expect(panel.getByRole("radiogroup", { name: "Absolute Stroke Width" })).toBeVisible();
    await expect(loopDial(page)).toBeVisible();
    // Authored has no curve; Custom shows DialKit's curve, and never a second Duration.
    await expect(curveGraph(page)).toHaveCount(0);
    await choose(page, "Easing", "Custom");
    await expect(curveGraph(page)).toBeVisible();
    await expect(panel.getByRole("slider", { name: "Duration" })).toHaveCount(1);
    await curveType(page, "Time").click();
    await expect(panel.getByRole("slider", { name: "Bounce" })).toHaveCount(kind.bounce ? 1 : 0);
    await expect(panel.getByRole("slider", { name: "Duration" })).toHaveCount(1);
  }
});

test("Repeat Delay shows only while Loop is on", async ({ page }) => {
  await page.goto("/icons/bell");
  const repeatDelay = controls(page).getByRole("slider", { name: "Repeat Delay" });
  await expect(loopDial(page)).toBeVisible();
  await expect(repeatDelay).toHaveCount(0);
  await choose(page, "Loop", "On");
  await expect(page).toHaveURL(/\/icons\/bell\?loop=1$/);
  await expect(repeatDelay).toBeVisible();
  await choose(page, "Loop", "Off");
  await expect(repeatDelay).toHaveCount(0);
  await expect(page).toHaveURL(/\/icons\/bell$/);
});

test("a typed cubic-bezier redraws the curve and goes into the URL and code", async ({ page }) => {
  await page.goto("/icons/bell");
  await choose(page, "Easing", "Custom");
  await expect(page).toHaveURL(/\/icons\/bell\?ease=0\.4,0,0\.2,1$/);
  const before = await curveGraph(page).getAttribute("d");

  await bezierField(page).fill("0.7, 0.1, 0.3, 0.95");
  await bezierField(page).press("Enter");
  await expect(page).toHaveURL(/\/icons\/bell\?ease=0\.7,0\.1,0\.3,0\.95$/);
  await expect(bezierField(page)).toHaveValue("0.7, 0.1, 0.3, 0.95");
  await expect(curveGraph(page)).not.toHaveAttribute("d", before!);
  await unfold(page);
  await expect(generated(page)).toContainText("0.7, 0.1, 0.3, 0.95");
});

test("Easing is Authored by default and again after Reset", async ({ page }) => {
  await page.goto("/icons/bell?ease=spring:0.3");
  await expect(easingDial(page)).toContainText("Custom");
  await expect(controls(page).getByRole("slider", { name: "Bounce" })).toHaveAttribute("aria-valuenow", "0.3");
  await controls(page).getByRole("button", { name: "Reset to default" }).click();
  await expect(page).toHaveURL(/\/icons\/bell$/);
  await expect(easingDial(page)).toContainText("Authored");
  await expect(curveGraph(page)).toHaveCount(0);
  await expect(controls(page).getByRole("slider", { name: "Bounce" })).toHaveCount(0);
  await unfold(page);
  await expect(generated(page)).toContainText('easing: "authored"');
});

test("Duration, Delay, Loop Count, Repeat delay, Absolute and a spring round-trip through the URL", async ({ page }) => {
  await page.goto("/icons/bell?duration=1.2&ease=physics:300,30,1&delay=0.5&loop=4&repeatDelay=1.5&absolute=1");
  const panel = controls(page);
  for (let i = 0; i < 2; i++) {
    await expect(panel.getByRole("slider", { name: "Duration" })).toHaveAttribute("aria-valuenow", "1.2");
    await expect(panel.getByRole("slider", { name: "Delay", exact: true })).toHaveAttribute("aria-valuenow", "0.5");
    await expect(loopDial(page)).toContainText("Count");
    await expect(panel.getByRole("slider", { name: "Count" })).toHaveAttribute("aria-valuenow", "4");
    await expect(panel.getByRole("slider", { name: "Repeat Delay" })).toHaveAttribute("aria-valuenow", "1.5");
    await expect(
      panel.getByRole("radiogroup", { name: "Absolute Stroke Width" }).getByRole("radio", { name: "On" }),
    ).toBeChecked();
    await expect(easingDial(page)).toContainText("Custom");
    await expect(panel.getByRole("slider", { name: "Stiffness" })).toHaveAttribute("aria-valuenow", "300");
    await expect(panel.getByRole("slider", { name: "Damping" })).toHaveAttribute("aria-valuenow", "30");
    await expect
      .poll(() => query(page))
      .toEqual({ duration: "1.2", ease: "physics:300,30,1", delay: "0.5", loop: "4", repeatDelay: "1.5", absolute: "1" });
    await page.reload();
  }

  // Tuned from the panel: Count moves the count; Off drops Count and the param.
  const count = panel.getByRole("slider", { name: "Count" });
  await count.focus();
  await page.keyboard.press("ArrowRight");
  await expect.poll(() => query(page).loop).toBe("5");
  await choose(page, "Loop", "Off");
  await expect(count).toHaveCount(0);
  await expect.poll(() => query(page).loop).toBeUndefined();
});

test("out-of-range timing in a link clamps to what the icon allows", async ({ page }) => {
  await page.goto("/icons/arrow-right?ease=0.3,-2,0.2,3&duration=99&delay=-1&loop=50&repeatDelay=9");
  await expect(easingDial(page)).toContainText("Custom");
  await expect(bezierField(page)).toHaveValue("0.3, 0, 0.2, 1");
  const max = await controls(page).getByRole("slider", { name: "Duration" }).getAttribute("aria-valuemax");
  await expect.poll(() => query(page)).toEqual({ ease: "0.3,0,0.2,1", duration: max!, loop: "10", repeatDelay: "5" });

  // The arrow can't overshoot at all: a spring loses its bounce.
  await page.goto("/icons/arrow-right?ease=spring:0.9");
  await expect.poll(() => query(page)).toEqual({ ease: "spring:0" });

  // A curve typed into bell's panel past its limit is clamped there, in the field too.
  await page.goto("/icons/bell");
  await choose(page, "Easing", "Custom");
  await bezierField(page).fill("0.3, -5, 0.2, 5");
  await bezierField(page).press("Enter");
  await expect.poll(() => query(page).ease).toMatch(/^0\.3,-[\d.]+,0\.2,[\d.]+$/);
  const [, y1, , y2] = query(page).ease.split(",").map(Number);
  expect(y1).toBeGreaterThan(-5);
  expect(y2).toBeLessThan(5);
  await expect(bezierField(page)).toHaveValue(query(page).ease.split(",").join(", "));
});

/** Opens another icon from the sidebar, as a client navigation (once the list is hydrated). */
async function openFromSidebar(page: Page, name: string) {
  const nav = page.getByRole("navigation", { name: "Icons" });
  const search = nav.getByRole("searchbox", { name: "Search icons" });
  await expect(search).toHaveAttribute("placeholder", /^Search [\d,]+ icons?$/);
  await search.fill(name);
  await nav.getByRole("link", { name, exact: true }).click();
  await expect(page).toHaveURL(new RegExp(`/icons/${name}$`));
}

test("switching icons keeps the controls panel's DOM and loads the new icon's defaults", { tag: "@dev" }, async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/icons/bell");
  const duration = controls(page).getByRole("slider", { name: "Duration" });
  await expect(duration).toHaveAttribute("aria-valuenow", "0.86");
  await duration.focus();
  await page.keyboard.press("ArrowRight");
  await expect(page).toHaveURL(/\/icons\/bell\?duration=0\.87$/);
  // Tag the DialKit panel and the Size row: a remount would replace them.
  await controls(page).locator(".dialkit-panel").evaluate((panel) => {
    (window as unknown as { probe: Element[] }).probe = [panel, panel.querySelector('[aria-label="Size"]')!.closest(".dialkit-slider-wrapper")!];
  });

  await openFromSidebar(page, "settings");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("settings");
  // settings' own default duration, nothing carried over from bell.
  await expect(duration).toHaveAttribute("aria-valuenow", "0.8");
  await expect.poll(() => sliderNames(page)).toEqual(["Duration", "Delay", "Size", "Stroke Width"]);
  expect(
    await page.evaluate(() =>
      (window as unknown as { probe: Element[] }).probe.every((el) => el.isConnected && document.querySelector(".dialkit-panel")?.contains(el)),
    ),
  ).toBe(true);
  await page.waitForTimeout(300);
  await expect(page).toHaveURL(/\/icons\/settings$/);
  await unfold(page);
  await expect(generated(page)).toContainText("duration: 0.8");
  expect(errors).toEqual([]);
});

test("the readout keeps its text node when the value is the same", async ({ page }) => {
  await page.goto("/icons/bell");
  const readout = page.getByRole("region", { name: "Playground" }).getByText(/px export$/);
  await expect(readout).toHaveText("24 px export");
  await readout.evaluate((span) => {
    (window as unknown as { probe: Node[] }).probe = [...span.childNodes];
  });
  // settings exports at 24 px too: the same text, so the same nodes.
  await openFromSidebar(page, "settings");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("settings");
  await expect(readout).toHaveText("24 px export");
  expect(
    await readout.evaluate((span) => {
      const probe = (window as unknown as { probe: Node[] }).probe;
      return probe.length === span.childNodes.length && probe.every((node, i) => node === span.childNodes[i] && node.isConnected);
    }),
  ).toBe(true);
});

test("a push to the open icon starts it afresh; Back restores the tuned visit", async ({ page }) => {
  await page.goto("/icons/settings");
  await openFromSidebar(page, "bell");
  const size = controls(page).getByRole("slider", { name: "Size" });
  await size.focus();
  await page.keyboard.press("ArrowRight");
  await expect(page).toHaveURL(/\/icons\/bell\?size=25$/);
  await openFromSidebar(page, "settings");
  await expect(size).toHaveAttribute("aria-valuenow", "24");
  await page.goBack();
  await expect(page).toHaveURL(/\/icons\/bell\?size=25$/);
  await expect(size).toHaveAttribute("aria-valuenow", "25");
  await unfold(page);
  await expect(generated(page)).toContainText("size: 25");
});

test("the folded component file renders only its visible lines, and unfolds to all of them", async ({ page }) => {
  await page.goto("/icons/bell");
  const codePanel = page.getByRole("region", { name: "Code", exact: true });
  await codePanel.getByRole("tab", { name: "Manual" }).click();
  const manual = codePanel.getByRole("tabpanel", { name: "Manual" });
  const file = manual.locator('pre[aria-busy="false"]');
  const unfold = manual.getByRole("button", { name: /^Show all \d+ lines$/ });
  await expect(unfold).toHaveAttribute("aria-expanded", "false");
  const lines = Number((await unfold.textContent())!.match(/\d+/)![0]);
  const shown = () => file.evaluate((pre) => ({ lines: pre.textContent!.replace(/\n$/, "").split("\n").length, nodes: pre.querySelectorAll("*").length }));
  const folded = await shown();
  expect(folded.lines).toBeLessThanOrEqual(22);
  expect(folded.nodes).toBeLessThan(600);
  await unfold.click();
  await expect(manual.getByRole("button", { name: "Fold the file" })).toHaveAttribute("aria-expanded", "true");
  expect((await shown()).lines).toBe(lines);
});

// Rule 17: the controls mount after hydration, so their column reserves its height
// on a phone, where the code below it is already on screen.
for (const name of ["bell", "settings", "loader"]) {
  test(`a cold editor load at 390 px does not shift (CLS < 0.01): ${name}`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.addInitScript(() => {
      const w = window as unknown as { __cls: number };
      w.__cls = 0;
      new PerformanceObserver((list) => {
        for (const e of list.getEntries() as (PerformanceEntry & { value: number; hadRecentInput: boolean })[])
          if (!e.hadRecentInput) w.__cls += e.value;
      }).observe({ type: "layout-shift", buffered: true });
    });
    await page.goto(`/icons/${name}`);
    await expect(controls(page).locator(".dialkit-root")).toBeVisible();
    await page.waitForTimeout(1000);
    expect(await page.evaluate(() => (window as unknown as { __cls: number }).__cls)).toBeLessThan(0.01);
  });
}

// The stage's scale is measured after hydration; the server renders a fallback.
// The readout swapping one for the other must not move a pixel (the caption
// rewrapping on a phone, the export size sliding sideways on desktop).
for (const [width, height, mobile] of [[390, 844, true], [1440, 900, false]] as const) {
  test(`the stage caption holds still while the stage is measured at ${width} px`, async ({ browser }) => {
    const context = await browser.newContext({ viewport: { width, height }, isMobile: mobile, hasTouch: mobile });
    const page = await context.newPage();
    await page.addInitScript(() => {
      const w = window as unknown as { __moved: string[] };
      w.__moved = [];
      new PerformanceObserver((list) => {
        type Source = { node?: Node | null; previousRect: DOMRectReadOnly; currentRect: DOMRectReadOnly };
        for (const e of list.getEntries() as (PerformanceEntry & { sources?: Source[] })[])
          for (const s of e.sources ?? []) {
            const el = s.node instanceof Element ? s.node : s.node?.parentElement;
            // Chrome also lists repainted text whose box did not move; only a move counts.
            const moved = s.previousRect.x !== s.currentRect.x || s.previousRect.y !== s.currentRect.y;
            if (moved && el?.closest('[aria-label="Playground"]')) w.__moved.push(el.outerHTML.slice(0, 80));
          }
      }).observe({ type: "layout-shift", buffered: true });
    });
    await page.goto("/icons/bell");
    await expect(page.getByText(/× preview/)).toBeVisible();
    await page.waitForTimeout(1000);
    expect(await page.evaluate(() => (window as unknown as { __moved: string[] }).__moved)).toEqual([]);
    await context.close();
  });
}

test("the editor opens an icon on Mount: the bell rings once with no hover", async ({ page }) => {
  await page.addInitScript(() => {
    const w = window as unknown as { __peak: number };
    w.__peak = 0;
    const tick = () => {
      const body = document.querySelector(`[aria-label="Playground"] svg [data-part="body"]`);
      if (body) {
        const t = getComputedStyle(body).transform;
        const m = t === "none" ? new DOMMatrix() : new DOMMatrix(t);
        w.__peak = Math.max(w.__peak, Math.abs((Math.atan2(m.b, m.a) * 180) / Math.PI));
      }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
  await page.goto("/icons/bell");
  await expect(controls(page).getByRole("button", { name: /^Trigger/ })).toContainText("Mount");
  await expect.poll(() => page.evaluate(() => (window as unknown as { __peak: number }).__peak)).toBeGreaterThan(5);
  await expect(page).toHaveURL(/\/icons\/bell$/);
});

/**
 * Watches the playground's main icon every frame: records which icon (by its
 * heading) was seen moving since the last `resetPlays`, and whether it is
 * still now.
 */
async function watchPlays(page: Page) {
  await page.addInitScript(() => {
    const w = window as unknown as { __moved: Record<string, boolean>; __still: boolean };
    w.__moved = {};
    w.__still = true;
    const tick = () => {
      const name = document.querySelector('[aria-label="Playground"] h1')?.textContent ?? "";
      const svg = document.querySelector(`[aria-label="Playground"] svg[aria-label="${CSS.escape(name)}"]`);
      let still = true;
      for (const part of svg?.querySelectorAll("[data-part]") ?? []) {
        const t = getComputedStyle(part).transform;
        if (t !== "none" && !new DOMMatrix(t).isIdentity) still = false;
      }
      w.__still = still;
      if (!still) w.__moved[name] = true;
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
}

/** Forgets earlier plays, once the icon on show is at rest. */
async function resetPlays(page: Page) {
  await expect.poll(() => page.evaluate(() => (window as unknown as { __still: boolean }).__still), { timeout: 5000 }).toBe(true);
  await page.evaluate(() => {
    (window as unknown as { __moved: Record<string, boolean> }).__moved = {};
  });
}

/** The icon on show is `name`, and it played since the last `resetPlays`. */
async function expectPlayed(page: Page, name: string) {
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(name);
  await expect
    .poll(() => page.evaluate((n) => (window as unknown as { __moved: Record<string, boolean> }).__moved[n] === true, name), {
      timeout: 5000,
    })
    .toBe(true);
}

test("every arrival at an icon plays it once: a, b, a again, Back and Forward", async ({ page }) => {
  await watchPlays(page);
  await page.goto("/icons/bell");
  await expectPlayed(page, "bell");

  await resetPlays(page);
  await openFromSidebar(page, "settings");
  await expectPlayed(page, "settings");

  await resetPlays(page);
  await openFromSidebar(page, "bell");
  await expectPlayed(page, "bell");

  await resetPlays(page);
  await page.goBack();
  await expect(page).toHaveURL(/\/icons\/settings$/);
  await expectPlayed(page, "settings");

  await resetPlays(page);
  await page.goForward();
  await expect(page).toHaveURL(/\/icons\/bell$/);
  await expectPlayed(page, "bell");

  // Out to the /icons grid and back into an icon already seen.
  await resetPlays(page);
  await page.goto("/icons");
  await page.getByRole("link", { name: "settings", exact: true }).first().click();
  await expect(page).toHaveURL(/\/icons\/settings$/);
  await expectPlayed(page, "settings");
});
