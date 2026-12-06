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
  ["tuned share link", "/icons/bell?trigger=mount&loop=1&intensity=1.5&size=128"],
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
