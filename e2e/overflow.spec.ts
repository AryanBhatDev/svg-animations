import { expect, test } from "@playwright/test";

// Nothing on any page reaches past the screen's edges. <body> clips sideways
// overflow, so scrollWidth alone would hide a box that pokes out: this walks
// every element instead and fails on one that lies past an edge, unless an
// ancestor that clips or scrolls (a code frame, a chip row) holds it inside
// the screen.

const pages = [
  ["landing", "/"],
  ["icons", "/icons"],
  ["editor", "/icons/bell"],
  ["three-layer share link", "/icons/rocket?layer=draw_parts_0.12_after_0_0_0_t_0.6_0.22_1_0.36_1&layer=pop_whole_0_after_0_0_0_s_0.5_0.4&layer=wiggle_whole_0_after_0_0_0_s_0.6_0.5"],
  ["docs", "/docs"],
] as const;

for (const [name, url] of pages) {
  for (const width of [375, 768, 1024, 1440]) {
    test(`${name}: nothing reaches past the screen at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(url);
      await page.waitForLoadState("networkidle");
      const spills = await page.evaluate(() => {
        const screen = document.documentElement.clientWidth;
        const heldInside = (element: Element) => {
          for (let parent = element.parentElement; parent && parent !== document.body; parent = parent.parentElement) {
            if (/(auto|scroll|hidden|clip)/.test(getComputedStyle(parent).overflowX)) {
              const box = parent.getBoundingClientRect();
              if (box.left >= -0.5 && box.right <= screen + 0.5) return true;
            }
          }
          return false;
        };
        const found: string[] = [];
        for (const element of document.querySelectorAll("body *")) {
          const box = element.getBoundingClientRect();
          if (!box.width || !box.height || element.closest(".sr-only")) continue;
          if ((box.left < -0.5 || box.right > screen + 0.5) && !heldInside(element)) {
            found.push(`${element.tagName.toLowerCase()} ${Math.round(box.left)}..${Math.round(box.right)}`);
          }
        }
        return found;
      });
      expect(spills).toEqual([]);
    });
  }
}
