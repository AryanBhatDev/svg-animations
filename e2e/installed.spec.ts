import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { type APIRequestContext, expect, type Page, test } from "@playwright/test";
import { build } from "rolldown";

// What `npx quiver-svg@latest add bell` installs: the file the install API
// (/api/v1/icons/bell, which the CLI reads) serves, written where the CLI
// writes it and bundled outside the site into a tiny app with only react,
// react-dom and motion. It rings like the preview and rests on bell's static
// frame.

/** Collects console errors and uncaught page errors. */
function watchErrors(page: Page) {
  const errors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  page.on("pageerror", (error) => errors.push(error.message));
  return errors;
}

/** bell's shapes as drawn in its source file, in order. */
const staticShapes = [...readFileSync(join(process.cwd(), "icons/bell.svg"), "utf8").matchAll(/ d="([^"]+)"/g)].map(
  ([, d]) => d,
);

/** The installed file from `url`, bundled into a page whose entry is `main` (it imports `BellIcon`). */
async function bundleInstalled(request: APIRequestContext, url: string, main: string) {
  const response = await request.get(url);
  expect(response.ok()).toBe(true);
  const file = await response.json();
  expect(file).toMatchObject({ name: "bell", componentName: "BellIcon", fileName: "bell.tsx", dependencies: ["motion"] });
  // A scratch project outside the site: only the installed file and an entry.
  const dir = mkdtempSync(join(tmpdir(), "quiver-installed-"));
  try {
    mkdirSync(join(dir, "components/icons"), { recursive: true });
    writeFileSync(join(dir, "components/icons", file.fileName), file.content);
    writeFileSync(join(dir, "main.tsx"), main);
    const { output } = await build({
      input: join(dir, "main.tsx"),
      cwd: dir,
      write: false,
      platform: "browser",
      // react, react-dom and motion come from the site's node_modules, as from the app's own.
      resolve: { modules: [join(process.cwd(), "node_modules")] },
      transform: { define: { "process.env.NODE_ENV": '"production"' } },
      output: { format: "iife" },
      // "use client" means nothing in a plain browser bundle.
      onLog: (level, log, report) => {
        if (log.code !== "MODULE_LEVEL_DIRECTIVE") report(level, log);
      },
    });
    return output[0].code;
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

let bundle = "";

test.beforeAll(async ({ request }) => {
  bundle = await bundleInstalled(
    request,
    "/api/v1/icons/bell",
    `import { createRoot } from "react-dom/client";
import { BellIcon } from "./components/icons/bell";
createRoot(document.getElementById("root")!).render(<BellIcon size={96} trigger="hover" aria-label="installed bell" />);`,
  );
});

test("an installed BellIcon rings on hover and rests on its static frame", async ({ page }) => {
  const errors = watchErrors(page);
  await page.setContent(`<!doctype html><div id="root" style="padding:40px"></div>`);
  await page.addScriptTag({ content: bundle });
  const icon = page.getByLabel("installed bell");
  const body = icon.locator('[data-part="body"]');
  await expect(body).toHaveCount(1);

  // From the moment the pointer enters, the body's rotation every frame.
  const box = (await icon.boundingBox())!;
  await page.mouse.move(box.x - 20, box.y - 20);
  const sampling = icon.evaluate(async (svg) => {
    const readings: number[] = [];
    const hovered = new Promise((resolve) => svg.addEventListener("pointerenter", resolve, { once: true }));
    svg.setAttribute("data-sampling", "");
    await hovered;
    const until = performance.now() + 1500;
    while (performance.now() < until) {
      await new Promise(requestAnimationFrame);
      const transform = getComputedStyle(svg.querySelector('[data-part="body"]')!).transform;
      const m = transform === "none" ? new DOMMatrix() : new DOMMatrix(transform);
      readings.push((Math.atan2(m.b, m.a) * 180) / Math.PI);
    }
    return readings;
  });
  await expect(icon).toHaveAttribute("data-sampling", "");
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  const readings = await sampling;

  // It rings: well past 5° one way, back the other, and ends at rest.
  expect(Math.max(...readings)).toBeGreaterThan(8);
  expect(Math.min(...readings)).toBeLessThan(-5);
  expect(readings.at(-1)).toBeCloseTo(0, 5);
  // On its static frame: bell's own shapes, unmoved, with nothing left from playing.
  const shapes = await icon.locator("path").evaluateAll((paths) => paths.map((p) => p.getAttribute("d")));
  expect(shapes).toEqual(staticShapes);
  await expect(icon.locator("path[stroke-dasharray]")).toHaveCount(0);
  expect(errors).toEqual([]);
});

/** The body's largest swing, in degrees, over `ms` from now. */
const peakSwing = (page: Page, ms: number) =>
  page.getByLabel("installed bell").evaluate(async (svg, ms) => {
    let peak = 0;
    const until = performance.now() + ms;
    while (performance.now() < until) {
      await new Promise(requestAnimationFrame);
      const transform = getComputedStyle(svg.querySelector('[data-part="body"]')!).transform;
      const m = transform === "none" ? new DOMMatrix() : new DOMMatrix(transform);
      peak = Math.max(peak, Math.abs((Math.atan2(m.b, m.a) * 180) / Math.PI));
    }
    return peak;
  }, ms);

test("an installed infinite BellIcon rings on after the hover ends, until stop()", async ({ page, request }) => {
  const errors = watchErrors(page);
  const infinite = await bundleInstalled(
    request,
    "/api/v1/icons/bell?loop=infinite",
    `import { useRef } from "react";
import { createRoot } from "react-dom/client";
import { BellIcon, BellIconConfig, type IconHandle } from "./components/icons/bell";
function App() {
  const bell = useRef<IconHandle>(null);
  return (
    <>
      <BellIcon ref={bell} size={96} trigger="hover" aria-label="installed bell" data-loop={String(BellIconConfig.loop)} />
      <button onClick={() => bell.current?.stop()}>Stop</button>
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);`,
  );
  await page.setContent(`<!doctype html><div id="root" style="padding:40px"></div>`);
  await page.addScriptTag({ content: infinite });
  const icon = page.getByLabel("installed bell");
  await expect(icon).toHaveAttribute("data-loop", "infinite");

  await icon.hover();
  await page.mouse.move(0, 0);
  await page.waitForTimeout(1500);
  // Long after one ring (and the rest beat On would hold), it still rings.
  expect(await peakSwing(page, 1200)).toBeGreaterThan(5);

  await page.getByRole("button", { name: "Stop" }).click();
  await page.waitForTimeout(1200);
  expect(await peakSwing(page, 800)).toBeLessThan(0.01);
  await expect(icon.locator("path[stroke-dasharray]")).toHaveCount(0);
  expect(errors).toEqual([]);
});
