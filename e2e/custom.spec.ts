import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { expect, type Page, test } from "@playwright/test";
import { build } from "rolldown";

/** Collects console errors and uncaught page errors. */
function watchErrors(page: Page) {
  const errors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  page.on("pageerror", (error) => errors.push(error.message));
  return errors;
}

/**
 * Hovers the icon and samples, every frame from the moment it is hovered for
 * `ms`, the rotation (degrees) of its part matching `partSelector`, read from
 * its computed transform matrix.
 */
async function rotationsOnHover(page: Page, svgSelector: string, partSelector: string, ms: number) {
  const svg = page.locator(svgSelector).first();
  const box = (await svg.boundingBox())!;
  await page.mouse.move(box.x - 20, box.y - 20);
  const sampling = svg.evaluate(
    async (svg, { partSelector, ms }) => {
      const readings: number[] = [];
      const hovered = new Promise((resolve) => svg.addEventListener("pointerenter", resolve, { once: true }));
      svg.setAttribute("data-sampling", "");
      await hovered;
      const until = performance.now() + ms;
      while (performance.now() < until) {
        await new Promise(requestAnimationFrame);
        const part = svg.querySelector(partSelector);
        const transform = part ? getComputedStyle(part).transform : "none";
        const m = transform === "none" ? new DOMMatrix() : new DOMMatrix(transform);
        readings.push((Math.atan2(m.b, m.a) * 180) / Math.PI);
      }
      return readings;
    },
    { partSelector, ms },
  );
  // Once the listener is in place.
  await expect(svg).toHaveAttribute("data-sampling", "");
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  return sampling;
}

test("the editor opens on Custom with only its five controls", { tag: "@dev" }, async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/icons/bell");
  const controls = page.getByRole("complementary", { name: "Controls" });
  const modes = controls.getByRole("group", { name: "Animation" });

  await expect(modes.getByRole("button", { name: "Custom" })).toHaveAttribute("aria-pressed", "true");
  await expect(modes.getByRole("button", { name: "Normal" })).toHaveAttribute("aria-pressed", "false");
  // Trigger, speed, intensity, loop and colour.
  await expect(controls.getByText("Trigger", { exact: true })).toBeVisible();
  await expect(controls.getByRole("slider", { name: "Speed" })).toBeVisible();
  await expect(controls.getByRole("slider", { name: "Intensity" })).toBeVisible();
  await expect(controls.getByText("Loop", { exact: true })).toBeVisible();
  await expect(controls.getByText("Colour", { exact: true })).toBeVisible();
  // Nothing of Normal's.
  await expect(controls.getByRole("slider", { name: "Size" })).toHaveCount(0);
  await expect(controls.getByRole("slider", { name: "Stroke Width" })).toHaveCount(0);
  await expect(controls.getByText("Layer 1", { exact: true })).toHaveCount(0);
  await expect(controls.getByRole("button", { name: "Add layer" })).toHaveCount(0);
  // The untuned Custom animation is the default: nothing in the URL.
  await expect(page).toHaveURL(/\/icons\/bell$/);
  const code = page.getByRole("region", { name: "Code" }).locator('pre[aria-busy="false"] code');
  await expect(code).toContainText("choreography:");
  expect(errors).toEqual([]);
});

test("switching to Normal and back keeps each tab's tweaks", { tag: "@dev" }, async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/icons/bell");
  const controls = page.getByRole("complementary", { name: "Controls" });
  const modes = controls.getByRole("group", { name: "Animation" });
  const code = page.getByRole("region", { name: "Code" }).locator('pre[aria-busy="false"] code');

  const speed = controls.getByRole("slider", { name: "Speed" });
  await speed.focus();
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowRight");
  await expect(speed).toHaveAttribute("aria-valuenow", "1.1");
  await expect(page).toHaveURL(/\/icons\/bell\?speed=1\.1$/);

  // Normal starts from the global default, not from a copy of Custom.
  await modes.getByRole("button", { name: "Normal" }).click();
  const size = controls.getByRole("slider", { name: "Size" });
  await expect(size).toHaveAttribute("aria-valuenow", "24");
  await expect(controls.getByText("Layer 1", { exact: true })).toBeVisible();
  await expect(controls.getByRole("slider", { name: "Speed" })).toHaveCount(0);
  await expect(page).toHaveURL(/\/icons\/bell\?mode=normal$/);
  await expect(code).toContainText('preset: "draw"');
  await size.focus();
  await page.keyboard.press("ArrowRight");
  await expect(size).toHaveAttribute("aria-valuenow", "25");
  await expect(page).toHaveURL(/\/icons\/bell\?size=25$/);

  await modes.getByRole("button", { name: "Custom" }).click();
  await expect(controls.getByRole("slider", { name: "Speed" })).toHaveAttribute("aria-valuenow", "1.1");
  await expect(page).toHaveURL(/\/icons\/bell\?speed=1\.1$/);
  await expect(code).toContainText("speed: 1.1");

  await modes.getByRole("button", { name: "Normal" }).click();
  await expect(controls.getByRole("slider", { name: "Size" })).toHaveAttribute("aria-valuenow", "25");
  await expect(page).toHaveURL(/\/icons\/bell\?size=25$/);
  expect(errors).toEqual([]);
});

test("a mode=normal link opens Normal; Reset returns to Custom", async ({ page }) => {
  await page.goto("/icons/bell?mode=normal&trigger=loop");
  const controls = page.getByRole("complementary", { name: "Controls" });
  const modes = controls.getByRole("group", { name: "Animation" });
  await expect(modes.getByRole("button", { name: "Normal" })).toHaveAttribute("aria-pressed", "true");
  await expect(controls.getByRole("slider", { name: "Size" })).toBeVisible();

  await page.getByRole("region", { name: "Playground" }).getByRole("button", { name: "Reset to default" }).click();
  await expect(page).toHaveURL(/\/icons\/bell$/);
  await expect(modes.getByRole("button", { name: "Custom" })).toHaveAttribute("aria-pressed", "true");
  // Normal is back at the global default too.
  await modes.getByRole("button", { name: "Normal" }).click();
  await expect(page).toHaveURL(/\/icons\/bell\?mode=normal$/);
});

test("the bell rings on hover in the editor, and ends on its static frame", { tag: "@dev" }, async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/icons/bell");
  const icon = page.getByRole("region", { name: "Playground" }).getByRole("img", { name: "bell" });
  await expect(icon.locator('[data-motion-part="body"]')).toHaveCount(1);

  const readings = await rotationsOnHover(page, '[role="img"][aria-label="bell"]', '[data-motion-part="body"]', 1200);

  expect(Math.max(...readings)).toBeGreaterThan(3);
  expect(Math.min(...readings)).toBeLessThan(-3);
  expect(readings.at(-1)).toBeCloseTo(0, 5);
  expect(errors).toEqual([]);
});

test.describe("a shadcn-installed component", () => {
  let bundle = "";

  // What `npx shadcn add @quiver-svg/bell` installs, bundled into a tiny app.
  test.beforeAll(async ({ request }) => {
    const item = await (await request.get("/r/bell.json")).json();
    const dir = mkdtempSync(join(process.cwd(), "node_modules/.installed-"));
    try {
      mkdirSync(join(dir, "components/icons"), { recursive: true });
      writeFileSync(join(dir, "components/icons/bell.tsx"), item.files[0].content);
      writeFileSync(
        join(dir, "main.tsx"),
        `import { createRoot } from "react-dom/client";
import { Bell } from "./components/icons/bell";
createRoot(document.getElementById("root")!).render(<Bell size={96} aria-label="installed bell" />);`,
      );
      const { output } = await build({
        input: join(dir, "main.tsx"),
        cwd: process.cwd(),
        write: false,
        platform: "browser",
        transform: { define: { "process.env.NODE_ENV": '"production"' } },
        output: { format: "iife" },
      });
      bundle = output[0].code;
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  test("rings on hover", async ({ page }) => {
    const errors = watchErrors(page);
    await page.setContent(`<!doctype html><div id="root" style="padding:40px"></div>`);
    await page.addScriptTag({ content: bundle });
    const icon = page.getByLabel("installed bell");
    await expect(icon.locator('[data-motion-part="body"]')).toHaveCount(1);

    const readings = await rotationsOnHover(page, '[aria-label="installed bell"]', '[data-motion-part="body"]', 1200);

    expect(Math.max(...readings)).toBeGreaterThan(3);
    expect(Math.min(...readings)).toBeLessThan(-3);
    expect(readings.at(-1)).toBeCloseTo(0, 5);
    expect(errors).toEqual([]);
  });
});
