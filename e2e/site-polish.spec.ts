import { devices, expect, test } from "@playwright/test";

// Site-wide behaviour from docs/site-rules.md: a theme switch is one frame
// (rule 23), touch targets are 44 px on coarse pointers (rule 31), and the
// /icons search answers Cmd/Ctrl+K (rule 28).

test.afterEach(async ({ page }) => {
  await page.evaluate(() => localStorage.removeItem("quiver-theme")).catch(() => {});
});

for (const url of ["/", "/icons", "/docs"]) {
  test(`${url}: a theme switch changes every colour in one frame, with no transitions`, async ({ page }) => {
    await page.goto(url);
    // From the keyboard, so the button's own hover and press feedback isn't counted.
    const toggle = page.getByRole("button", { name: /switch to light theme/i });
    await toggle.focus();
    await page.waitForTimeout(300);
    await page.evaluate(() => {
      (window as unknown as { runs: number }).runs = 0;
      document.addEventListener("transitionrun", () => (window as unknown as { runs: number }).runs++, true);
    });
    await page.keyboard.press("Enter");
    await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
    // The hold lasts two frames, then transitions work again.
    await expect(page.locator("html")).not.toHaveClass(/theme-swap/);
    await page.waitForTimeout(300);
    expect(await page.evaluate(() => (window as unknown as { runs: number }).runs)).toBe(0);
  });
}

test("with no saved theme, the site follows the system, live, until a choice is saved (rule 41)", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/icons", { waitUntil: "commit" });
  // Set before first paint by the head script.
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await page.emulateMedia({ colorScheme: "dark" });
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page.emulateMedia({ colorScheme: "light" });
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");

  // A saved choice wins over the system, now and on the next visit.
  await page.getByRole("button", { name: /switch to dark theme/i }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page.emulateMedia({ colorScheme: "dark" });
  await page.emulateMedia({ colorScheme: "light" });
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page.reload({ waitUntil: "commit" });
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
});

test.describe("on a touch screen", () => {
  const { viewport, userAgent, deviceScaleFactor, isMobile, hasTouch } = devices["iPhone 13"];
  test.use({ viewport, userAgent, deviceScaleFactor, isMobile, hasTouch });

  for (const url of ["/", "/icons", "/docs"]) {
    test(`${url}: every control has a 44 px hit area`, async ({ page }) => {
      await page.goto(url);
      const small = await page.evaluate(() => {
        const out: string[] = [];
        for (const el of document.querySelectorAll<HTMLElement>("a, button, input, select, [role=tab]")) {
          const r = el.getBoundingClientRect();
          if (r.width <= 1 || r.height <= 1 || getComputedStyle(el).visibility === "hidden") continue;
          // Links inside running text are exempt (WCAG 2.5.8's inline exception).
          if (el.tagName === "A" && getComputedStyle(el).display === "inline" && !el.classList.contains("hit-area")) continue;
          let w = r.width;
          let h = r.height;
          // An absolutely positioned pseudo-element extends the hit area.
          for (const pseudo of ["::before", "::after"]) {
            const p = getComputedStyle(el, pseudo);
            if (p.content === "none" || p.position !== "absolute") continue;
            const px = (v: string) => (v === "auto" ? 0 : parseFloat(v));
            w = Math.max(w, r.width - px(p.left) - px(p.right));
            h = Math.max(h, r.height - px(p.top) - px(p.bottom));
          }
          // DialKit's edge-to-edge switch buttons only grow in height (their pill is measured from them).
          const minWidth = el.classList.contains("dialkit-segmented-button") ? 0 : 43.5;
          if (w < minWidth || h < 43.5) out.push(`${(el.getAttribute("aria-label") ?? el.textContent ?? "").trim().slice(0, 24)} ${Math.round(w)}x${Math.round(h)}`);
        }
        return out;
      });
      expect(small).toEqual([]);
    });
  }
});

test("/icons: Cmd+K and Ctrl+K focus the search", async ({ page }) => {
  await page.goto("/icons");
  const search = page.getByRole("searchbox", { name: "Search icons" });
  await page.locator("body").click({ position: { x: 5, y: 300 } });
  await page.keyboard.press("Meta+k");
  await expect(search).toBeFocused();
  await search.blur();
  await page.keyboard.press("Control+k");
  await expect(search).toBeFocused();
});
