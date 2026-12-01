import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, type Page, test } from "@playwright/test";
import { build } from "rolldown";

// What `npx shadcn add @quiver-svg/bell` installs, bundled outside the site
// into a tiny app with only react, react-dom and motion: it rings like the
// preview and rests on bell's static frame.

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

let bundle = "";

test.beforeAll(async ({ request }) => {
  const response = await request.get("/r/bell.json");
  expect(response.ok()).toBe(true);
  const item = await response.json();
  // A scratch project outside the site: only the installed file and an entry.
  const dir = mkdtempSync(join(tmpdir(), "quiver-installed-"));
  try {
    mkdirSync(join(dir, "components/icons"), { recursive: true });
    writeFileSync(join(dir, "components/icons/bell.tsx"), item.files[0].content);
    writeFileSync(
      join(dir, "main.tsx"),
      `import { createRoot } from "react-dom/client";
import { BellIcon } from "./components/icons/bell";
createRoot(document.getElementById("root")!).render(<BellIcon size={96} trigger="hover" aria-label="installed bell" />);`,
    );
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
    bundle = output[0].code;
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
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
