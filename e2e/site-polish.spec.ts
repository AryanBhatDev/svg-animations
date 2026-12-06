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
    // The hero's canvas fades in once Rive has drawn, which under load can
    // land after the switch; that fade is the page loading, not the theme.
    if (url === "/") await expect(page.locator(".hero-canvas")).toHaveAttribute("data-status", "playing");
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

// Rule 17 on a slow connection: the web fonts land after the first paint, and
// the fallback's wrapping must never be swapped for the font's mid-read (the
// docs' paragraphs rewrapped by a line, CLS ~0.1). Fonts are held back here so
// they always arrive late, as they do on Slow 4G.
for (const [width, height] of [[390, 844], [1440, 900]] as const) {
  for (const url of ["/", "/icons", "/icons/bell", "/docs"]) {
    test(`${url} at ${width} px: late web fonts move nothing`, async ({ browser }) => {
      const mobile = width < 500;
      const context = await browser.newContext({ viewport: { width, height }, isMobile: mobile, hasTouch: mobile });
      const page = await context.newPage();
      await page.route(/\.woff2$/, async (route) => {
        await new Promise((resolve) => setTimeout(resolve, 1500));
        await route.continue();
      });
      await page.addInitScript(() => {
        const w = window as unknown as { __cls: number };
        w.__cls = 0;
        new PerformanceObserver((list) => {
          for (const e of list.getEntries() as unknown as { value: number }[]) w.__cls += e.value;
        }).observe({ type: "layout-shift", buffered: true });
      });
      await page.goto(url, { waitUntil: "load" });
      await page.waitForTimeout(2500);
      expect(await page.evaluate(() => (window as unknown as { __cls: number }).__cls)).toBe(0);
      await context.close();
    });
  }
}

// Fonts are self-hosted by next/font. The editor's control panel library ships
// a stylesheet that @imports Geist Mono from Google Fonts with display=swap: a
// third-party request on every editor load, and a second face that swapped in
// late over the self-hosted one.
test("the editor loads no fonts or styles from a third party", async ({ page }) => {
  const external: string[] = [];
  page.on("request", (request) => {
    const url = new URL(request.url());
    if (!["localhost", "127.0.0.1"].includes(url.hostname)) external.push(url.host);
  });
  await page.goto("/icons/bell", { waitUntil: "load" });
  await expect(page.getByRole("complementary", { name: "Controls" }).locator(".dialkit-root")).toBeVisible();
  await page.waitForTimeout(500);
  expect(external).toEqual([]);
});
