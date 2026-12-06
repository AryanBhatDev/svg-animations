import { devices, expect, test, type Page } from "@playwright/test";

// The platform layer on a phone (mobile-native pass): no sticky hover, no tap
// flash, no input zoom, no tap delay, controls whose labels a long press can't
// select, sliders that let the page scroll, full-screen sheets that hold the
// page still, and browser chrome that wears the site's theme, not the OS's.
// Chromium's iPhone emulation (touch, coarse pointer, no hover). It cannot
// reproduce sticky hover, the tap delay or input zoom themselves, so these
// assert the CSS that prevents them; real hardware is still the bar.

const { viewport, userAgent, deviceScaleFactor, isMobile, hasTouch } = devices["iPhone 13"];

test.afterEach(async ({ page }) => {
  await page.evaluate(() => localStorage.removeItem("quiver-theme")).catch(() => {});
});

/** Every :hover selector in the site's own CSS that isn't inside a fine-pointer hover query. */
async function ungatedHovers(page: Page) {
  return page.evaluate(() => {
    const out: string[] = [];
    const walk = (rules: CSSRuleList, gated: boolean) => {
      for (const rule of Array.from(rules)) {
        if (rule instanceof CSSMediaRule) {
          const text = rule.conditionText.replace(/\s+/g, " ");
          walk(rule.cssRules, gated || (/hover: ?hover/.test(text) && /pointer: ?fine/.test(text)));
        } else if (rule instanceof CSSStyleRule) {
          // A :hover that only resets a third-party hover to nothing is fine.
          // So is the reduced-motion rule that only takes a hover's movement away.
          const body = rule.cssText.slice(rule.cssText.indexOf("{"));
          const resets = /^\{\s*(transform: none|background: (transparent|0px 0px));\s*\}$/.test(body);
          if (!gated && rule.selectorText.includes(":hover") && !resets) out.push(rule.selectorText);
          if (rule.cssRules?.length) walk(rule.cssRules, gated);
        } else if ("cssRules" in rule) {
          walk((rule as CSSGroupingRule).cssRules, gated);
        }
      }
    };
    for (const sheet of Array.from(document.styleSheets)) {
      try {
        walk(sheet.cssRules, false);
      } catch {
        // Cross-origin sheet: not ours.
      }
    }
    // DialKit's own stylesheet is third party; editor.css restyles what we use.
    return out.filter((s) => !/^\.dialkit|^\[data-dialkit|^:root \.dialkit/.test(s));
  });
}

test.describe("on a phone", () => {
  test.use({ viewport, userAgent, deviceScaleFactor, isMobile, hasTouch });

  for (const url of ["/", "/icons", "/icons/bell", "/docs"]) {
    test(`${url}: every hover style is gated to a fine pointer, so a tap never leaves one stuck`, async ({ page }) => {
      await page.goto(url);
      expect(await ungatedHovers(page)).toEqual([]);
    });
  }

  test("taps don't flash the browser's highlight, and controls answer without a double-tap wait", async ({ page }) => {
    await page.goto("/icons");
    const html = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue("-webkit-tap-highlight-color"));
    expect(html).toBe("rgba(0, 0, 0, 0)");
    for (const selector of ["button", "a", "summary"]) {
      const el = page.locator(selector).first();
      if ((await el.count()) === 0) continue;
      expect(await el.evaluate((e) => getComputedStyle(e).touchAction), selector).toBe("manipulation");
    }
  });

  for (const url of ["/", "/icons/bell", "/docs"]) {
    test(`${url}: a long press on a control doesn't select its label`, async ({ page }) => {
      await page.goto(url);
      const selectable = await page.locator("button:visible, [role=button]:visible").evaluateAll((els) =>
        els
          .filter((e) => (getComputedStyle(e).getPropertyValue("-webkit-user-select") || getComputedStyle(e).userSelect) !== "none")
          .map((e) => e.outerHTML.slice(0, 80)),
      );
      expect(selectable).toEqual([]);
      // Content stays selectable.
      expect(await page.locator("h1").first().evaluate((e) => getComputedStyle(e).userSelect)).not.toBe("none");
    });
  }

  for (const url of ["/icons", "/icons/bell"]) {
    test(`${url}: inputs are at least 16px, so focusing one doesn't zoom the page`, async ({ page }) => {
      await page.goto(url);
      if (url === "/icons/bell") await page.getByRole("button", { name: "Icons", exact: true }).click();
      const sizes = await page.locator("input:visible, select:visible, textarea:visible").evaluateAll((els) =>
        els.map((e) => parseFloat(getComputedStyle(e).fontSize)),
      );
      expect(sizes.length).toBeGreaterThan(0);
      for (const size of sizes) expect(size).toBeGreaterThanOrEqual(16);
    });
  }

  test("the editor's sliders let a vertical swipe scroll the page", async ({ page }) => {
    await page.goto("/icons/bell");
    const slider = page.locator(".editor-controls .dialkit-slider").first();
    await expect(slider).toBeAttached();
    expect(await slider.evaluate((e) => getComputedStyle(e).touchAction)).toBe("pan-y");
  });

  for (const [url, open] of [
    ["/icons/bell", "Icons"],
    ["/docs", /sections|on this page/i],
  ] as const) {
    test(`${url}: the full-screen sheet holds the page behind it still`, async ({ page }) => {
      await page.goto(url);
      await page.getByRole("button", { name: open, exact: typeof open === "string" }).first().click();
      const dialog = page.locator("dialog[open]");
      await expect(dialog).toBeVisible();
      expect(await page.evaluate(() => getComputedStyle(document.documentElement).overflowY)).toBe("hidden");
      expect(await dialog.evaluate((e) => getComputedStyle(e).overscrollBehaviorY)).toBe("contain");
      await page.keyboard.press("Escape");
      await expect(dialog).toBeHidden();
      expect(await page.evaluate(() => getComputedStyle(document.documentElement).overflowY)).not.toBe("hidden");
    });
  }
});

test.describe("browser chrome", () => {
  test.use({ viewport, userAgent, deviceScaleFactor, isMobile, hasTouch, colorScheme: "light" });

  const themeColors = (page: Page) =>
    // The distinct colours across every tag (a client-side navigation adds tags).
    page
      .locator('meta[name="theme-color"]')
      .evaluateAll((els) => [...new Set(els.map((e) => e.getAttribute("content")))]);

  test("the status bar wears the site's theme, not the OS's, from load and on every switch", async ({ page }) => {
    await page.goto("/icons");
    // The tags as served: one colour per OS scheme.
    const served = await (await page.request.get("/icons")).text();
    const tag = (scheme: string) =>
      served.match(new RegExp(`<meta name="theme-color" content="(#[0-9a-f]+)" media="\\(prefers-color-scheme: ${scheme}\\)"`))?.[1];
    const light = tag("light");
    const dark = tag("dark");
    expect(light).toBeTruthy();
    expect(dark).toBeTruthy();
    expect(light).not.toBe(dark);
    await expect.poll(() => themeColors(page)).toEqual([light]);
    // A light OS, the visitor picks dark: every theme-color tag says dark.
    await page.getByRole("button", { name: /switch to dark theme/i }).click();
    await expect.poll(() => themeColors(page)).toEqual([dark]);
    // It survives a client-side navigation and a reload.
    await page.getByRole("link", { name: /docs/i }).first().click();
    await expect(page).toHaveURL(/\/docs/);
    await expect.poll(() => themeColors(page)).toEqual([dark]);
    await page.reload();
    await expect.poll(() => themeColors(page)).toEqual([dark]);
    // And back to light.
    await page.getByRole("button", { name: /switch to light theme/i }).click();
    await expect.poll(() => themeColors(page)).toEqual([light]);
  });
});
