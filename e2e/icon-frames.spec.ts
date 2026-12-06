import { readdirSync } from "node:fs";
import { join } from "node:path";
import { expect, type Locator, type Page, test } from "@playwright/test";

// Frame capture, per icon, on the dev contact sheet (/dev/contact-sheet,
// development only: these run in the "dev" project, against `next dev`). The
// sheet draws each frame from the deterministic sampler (lib/icons/frames),
// so a frame is the motion at an exact share of its cycle. For every icon in
// icons/:
// - the first and last frames are the static art (the live icon at rest):
//   the same shapes in the same places, painted the same (shown, opaque,
//   undashed), so a draw that starts empty fails,
// - at its highest intensity no stroke leaves the 24×24 box at any of 121
//   frames (measured along each shape, stroke width included), under its
//   authored easing and the worst custom ones (see EASES),
// - a looping motion ends where it starts,
// - the real runtime, played, comes back to rest on the static art.
// In the production build the sheet is a 404.

const ICONS = readdirSync(join(process.cwd(), "icons"))
  .filter((file) => file.endsWith(".svg"))
  .map((file) => file.slice(0, -4))
  .sort();

/**
 * One shape's extent in viewBox units, stroke included, and how it is
 * painted: whether it shows, how opaque it is (its groups included) and its
 * dash pattern. Geometry alone would pass a stroke that is there but undrawn.
 */
type Extent = { minX: number; minY: number; maxX: number; maxY: number; paint: string };

/**
 * Every art shape in each matched SVG, measured in that SVG's viewBox units:
 * points along the shape mapped through its transforms, padded by half the
 * stroke width (scaled with the shape), and its paint (visibility, opacity
 * through its groups, stroke-dasharray, stroke-dashoffset). In DOM order,
 * one list per SVG.
 */
function measure(svgs: Locator): Promise<Extent[][]> {
  return svgs.evaluateAll((elements) =>
    elements.map((svg) => {
      const toViewBox = (svg as SVGSVGElement).getScreenCTM()!.inverse();
      const shapes = Array.from(
        svg.querySelectorAll<SVGGeometryElement>(
          "path:not([data-stroke-piece]), circle, ellipse, line, polyline, polygon, rect:not([data-pivot])",
        ),
      );
      return shapes.map((shape) => {
        const m = toViewBox.multiply(shape.getScreenCTM()!);
        const half = (Number(getComputedStyle(shape).strokeWidth.replace("px", "")) / 2) * Math.sqrt(Math.abs(m.a * m.d - m.b * m.c));
        const length = shape.getTotalLength();
        const box = { minX: Infinity, minY: Infinity, maxX: -Infinity, maxY: -Infinity };
        const samples = 240;
        for (let i = 0; i <= samples; i += 1) {
          const local = shape.getPointAtLength((length * i) / samples);
          const p = new DOMPoint(local.x, local.y).matrixTransform(m);
          box.minX = Math.min(box.minX, p.x - half);
          box.minY = Math.min(box.minY, p.y - half);
          box.maxX = Math.max(box.maxX, p.x + half);
          box.maxY = Math.max(box.maxY, p.y + half);
        }
        const style = getComputedStyle(shape);
        let opacity = 1;
        for (let node: Element | null = shape; node && node !== svg.parentElement; node = node.parentElement) {
          opacity *= Number(getComputedStyle(node).opacity);
        }
        const paint = [style.visibility, opacity, style.strokeDasharray, style.strokeDashoffset].join(" | ");
        return { ...box, paint };
      });
    }),
  );
}

/** Asserts two measures of the same art match, shape by shape, within `tolerance` viewBox units. */
function expectSameArt(actual: Extent[], expected: Extent[], what: string, tolerance = 0.02) {
  expect(actual.length, `${what}: shape count`).toBe(expected.length);
  actual.forEach((box, i) => {
    for (const key of ["minX", "minY", "maxX", "maxY"] as const) {
      expect(Math.abs(box[key] - expected[i][key]), `${what}: shape ${i + 1} ${key}`).toBeLessThanOrEqual(tolerance);
    }
    expect(box.paint, `${what}: shape ${i + 1} paint (visibility | opacity | dasharray | dashoffset)`).toBe(expected[i].paint);
  });
}

/**
 * The easings the box is checked under: the authored one, and the worst a
 * tuner can ask for (the sheet holds each to the icon's safe overshoot, as
 * the runtime does): the most bounce, a curve far outside 0 to 1, and the
 * loosest physical spring.
 */
const EASES = ["", "spring:1", "0,-5,1,5", "physics:1000,1,0.1"];

const sheet = (page: Page, icon: string, query: string) =>
  page.goto(`/dev/contact-sheet?icon=${icon}&theme=light&${query}`);

const row = (page: Page, icon: string) => page.locator(`li[data-icon="${icon}"]`);

test("the contact sheet is a 404 in production", async ({ page }) => {
  const response = await page.goto("/dev/contact-sheet");
  expect(response?.status()).toBe(404);
});

test.describe("icon frames", { tag: "@dev" }, () => {
  test.beforeEach(({}, testInfo) => {
    test.skip(testInfo.project.name !== "dev", "the contact sheet is development only");
  });

  test("the sheet shows every icon at rest and five frames, in both themes", async ({ page }) => {
    // Two checks per icon per theme on one page: this grows with the library,
    // so it gets more room than the default.
    test.setTimeout(300_000);
    await page.goto("/dev/contact-sheet");
    for (const theme of ["Light theme", "Dark theme"]) {
      const panel = page.getByRole("region", { name: theme });
      for (const icon of ICONS) {
        const item = panel.locator(`li[data-icon="${icon}"]`);
        await expect(item.locator("svg[data-live]")).toHaveCount(1);
        await expect(item.locator("svg[data-frame]")).toHaveCount(5);
        await expect(item).toContainText("0%25%50%75%100%");
      }
    }
  });

  for (const icon of ICONS) {
    test(`${icon}: the first and last frames are the static art`, async ({ page }) => {
      await sheet(page, icon, "frames=2");
      const [rest] = await measure(row(page, icon).locator("svg[data-live]"));
      const [firstFrame, lastFrame] = await measure(row(page, icon).locator("svg[data-frame]"));
      expectSameArt(firstFrame, rest, "first frame");
      expectSameArt(lastFrame, rest, "last frame");
    });

    test(`${icon}: nothing leaves the 24×24 box at the highest intensity, under any easing`, async ({ page }) => {
      for (const ease of EASES) {
        await sheet(page, icon, `frames=121&intensity=max${ease && `&ease=${ease}`}`);
        const frames = row(page, icon).locator("svg[data-frame]");
        await expect(frames).toHaveCount(121);
        const progress = await frames.evaluateAll((svgs) => svgs.map((svg) => svg.getAttribute("data-frame")));
        (await measure(frames)).forEach((shapes, f) =>
          shapes.forEach((box, s) => {
            const where = `${ease || "authored"}: frame ${progress[f]}, shape ${s + 1}`;
            expect(box.minX, where).toBeGreaterThanOrEqual(-1e-3);
            expect(box.minY, where).toBeGreaterThanOrEqual(-1e-3);
            expect(box.maxX, where).toBeLessThanOrEqual(24 + 1e-3);
            expect(box.maxY, where).toBeLessThanOrEqual(24 + 1e-3);
          }),
        );
      }
    });

    test(`${icon}: a loop ends where it starts`, async ({ page }) => {
      await sheet(page, icon, "frames=2&intensity=max");
      test.skip((await row(page, icon).getAttribute("data-seamless")) === null, "it doesn't loop");
      const [firstFrame, lastFrame] = await measure(row(page, icon).locator("svg[data-frame]"));
      expectSameArt(lastFrame, firstFrame, "last frame against the first");
    });

    test(`${icon}: played, the real runtime comes back to rest on the static art`, async ({ page }) => {
      await sheet(page, icon, "frames=2");
      const live = row(page, icon).locator("svg[data-live]");
      const [before] = await measure(live);
      const duration = Number(await row(page, icon).getAttribute("data-duration"));
      await live.hover();
      // Mid-cycle it has left the static frame…
      await page.waitForTimeout(duration / 4);
      const moving = await live.evaluate((svg) =>
        Array.from(svg.querySelectorAll("[data-part]")).some((part) => getComputedStyle(part).transform !== "none") ||
        svg.querySelector("[stroke-dasharray]") !== null,
      );
      expect(moving, "moving mid-cycle").toBe(true);
      await page.mouse.move(0, 0);
      // …and once the cycle is over it is exactly the static frame again.
      await page.waitForTimeout(duration + 400);
      const [after] = await measure(live);
      expectSameArt(after, before, "after playing");
    });
  }
});
