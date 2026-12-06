import { expect, type Page, test } from "@playwright/test";

// Site motion against the craft bar (emil-review-animations): the hero's one
// entrance, the two full-screen sheets and press feedback.

/** Seconds from a computed time ("0.05s", "50ms"). */
const seconds = (value: string) => (value.endsWith("ms") ? parseFloat(value) / 1000 : parseFloat(value));

test("the hero's entrance is not a metronome: gaps shrink and decoration travels less", async ({ page }) => {
  await page.goto("/");
  const steps = await page.evaluate(() => {
    // The entrance runs while html.m-enter is set (cleared after it ends).
    document.documentElement.classList.add("m-enter");
    return [".hero-title", ".l-lead", ".l-btn-row", ".hero-media", ".hero-specs"].map((selector) => {
      const style = getComputedStyle(document.querySelector(selector)!);
      return { delay: style.animationDelay, travel: style.getPropertyValue("--enter-y").trim() };
    });
  });
  const delays = steps.map((step) => seconds(step.delay));
  const gaps = delays.slice(1).map((delay, i) => delay - delays[i]);
  for (const gap of gaps) expect(gap).toBeGreaterThan(0);
  // Each gap is shorter than the one before it.
  for (let i = 1; i < gaps.length; i++) expect(gaps[i]).toBeLessThan(gaps[i - 1] - 0.001);
  // The headline rises the full distance; the facts fade in place.
  const travel = steps.map((step) => parseFloat(step.travel || "NaN"));
  expect(travel[0]).toBe(8);
  expect(travel[4]).toBe(0);
  expect(travel[3]).toBeLessThan(travel[0]);
});

test.describe("on a phone", () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

  /** The open dialog and its backdrop on the first frame after opening. */
  async function firstFrame(page: Page) {
    await page.locator("[aria-haspopup=dialog]").first().click();
    return page.evaluate(
      () =>
        new Promise<{ opacity: number; backdrop: number; backdropColor: string; page: string }>((resolve) =>
          requestAnimationFrame(() => {
            const dialog = document.querySelector("dialog[open]")!;
            const backdrop = getComputedStyle(dialog, "::backdrop");
            resolve({
              opacity: parseFloat(getComputedStyle(dialog).opacity),
              backdrop: parseFloat(backdrop.opacity),
              backdropColor: backdrop.backgroundColor,
              page: getComputedStyle(document.body).backgroundColor,
            });
          }),
        ),
    );
  }

  for (const url of ["/docs", "/icons/bell"]) {
    test(`${url}: the full-screen sheet and its backdrop fade in together`, async ({ page }) => {
      await page.goto(url);
      const frame = await firstFrame(page);
      // The page doesn't blank in one frame under a sheet that is still fading.
      expect(frame.opacity).toBeLessThan(1);
      expect(frame.backdrop).toBeLessThan(1);
      // Both sheets settle on the page's own ground.
      expect(frame.backdropColor).toBe(frame.page);
    });

    test(`${url}: under reduced motion the sheet only fades, it does not travel`, async ({ page }) => {
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.goto(url);
      await page.locator("[aria-haspopup=dialog]").first().click();
      const dialog = page.locator("dialog[open]");
      await expect(dialog).toBeVisible();
      expect(await dialog.evaluate((el) => getComputedStyle(el).translate)).toMatch(/^(none|0px( 0px)?)$/);
    });
  }
});

test("a walkthrough pick presses in faster than it lets go, like every button", async ({ page }) => {
  await page.goto("/");
  const pick = page.locator(".pick").first();
  const timing = await pick.evaluate((el) => {
    const style = getComputedStyle(el);
    const props = style.transitionProperty.split(", ");
    const durations = style.transitionDuration.split(", ");
    return durations[props.indexOf("scale")];
  });
  // The release (the idle transition) is --duration-fast; the press is --duration-instant.
  expect(seconds(timing)).toBe(0.15);
});
