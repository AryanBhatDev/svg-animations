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
    const trigger = page.locator("[aria-haspopup=dialog]").first();
    await expect(trigger).toBeVisible();
    // Pressed and read inside the page: a click from the runner and a second
    // round trip to read can land after the 250 ms entrance has ended when
    // the machine is busy (parallel workers), so "first frame" wasn't.
    return trigger.evaluate(
      (button: HTMLElement) =>
        new Promise<{ opacity: number; backdrop: number; backdropColor: string; page: string }>((resolve) => {
          const read = () => {
            const dialog = document.querySelector("dialog[open]")!;
            const backdrop = getComputedStyle(dialog, "::backdrop");
            resolve({
              opacity: parseFloat(getComputedStyle(dialog).opacity),
              backdrop: parseFloat(backdrop.opacity),
              backdropColor: backdrop.backgroundColor,
              page: getComputedStyle(document.body).backgroundColor,
            });
          };
          // The first frame after the dialog opens. A press before hydration
          // is lost, so press again until it opens.
          const observer = new MutationObserver(() => {
            if (!document.querySelector("dialog[open]")) return;
            observer.disconnect();
            clearInterval(retry);
            requestAnimationFrame(read);
          });
          observer.observe(document.body, { subtree: true, attributeFilter: ["open"] });
          const retry = setInterval(() => button.click(), 500);
          button.click();
        }),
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

/** The pause button's icon at load, and on the first frame after a press. */
async function pauseSwap(page: Page) {
  const button = page.getByRole("button", { name: /^(Pause|Play) the icon wall$/ });
  const atLoad = await button.locator("span").first().evaluate((el) => getComputedStyle(el).transitionProperty);
  // Pressed and read in one page task, so a busy runner can't let the 150 ms
  // swap finish between the press and the read. Waits for hydration first.
  await expect(button).toHaveAttribute("aria-label", /icon wall$/);
  const before = await button.getAttribute("aria-label");
  const firstFrame = await button.evaluate(
    (el: HTMLElement, label) =>
      new Promise<{ opacity: number; scale: string }>((resolve) => {
        const observer = new MutationObserver(() => {
          if (el.getAttribute("aria-label") === label) return;
          observer.disconnect();
          clearInterval(retry);
          requestAnimationFrame(() => {
            const icon = getComputedStyle(el.querySelector("span")!);
            resolve({ opacity: Number(icon.opacity), scale: icon.scale });
          });
        });
        observer.observe(el, { attributeFilter: ["aria-label"] });
        // A press before hydration is lost: press again until it lands.
        const retry = setInterval(() => el.click(), 500);
        el.click();
      }),
    before,
  );
  return { atLoad, firstFrame };
}

test("pause and play swap their icons with a quick fade and grow, never on load", async ({ page }) => {
  await page.goto("/");
  const { atLoad, firstFrame } = await pauseSwap(page);
  // The server-rendered icon doesn't animate in with the page.
  expect(atLoad).not.toContain("opacity");
  expect(firstFrame.opacity).toBeLessThan(1);
  expect(firstFrame.scale).not.toBe("none");
});

test.describe("with reduced motion", () => {
  test.use({ reducedMotion: "reduce" });

  test("the pause and play swap only fades", async ({ page }) => {
    await page.goto("/");
    const { firstFrame } = await pauseSwap(page);
    expect(firstFrame.opacity).toBeLessThan(1);
    expect(["none", "1"]).toContain(firstFrame.scale);
  });
});
