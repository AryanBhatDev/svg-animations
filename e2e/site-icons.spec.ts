import { expect, test, type Locator, type Page } from "@playwright/test";

// The site is its own user: its icons animate through the Engine, quietly,
// only when the visitor does something, never cropped, and not at all when
// the visitor asks for reduced motion.

type Frame = { opacity: number; drawn: boolean; still: boolean; inside: boolean };

const toggle = (page: Page) => page.getByRole("button", { name: /^Switch to (light|dark) theme$/ });

/**
 * Records, on every frame while `act` runs and for `ms` after, how far the
 * visible icon inside `control` is drawn and at rest (its shapes' lowest opacity,
 * whether every stroke is fully drawn, whether every part is unmoved), and whether the icon stays inside
 * the control (nothing cropped by it).
 */
async function sampleWhile(page: Page, control: Locator, act: () => Promise<void>, ms = 900): Promise<Frame[]> {
  await control.evaluate((el) => {
    const w = window as unknown as { __frames: Frame[]; __sampling: boolean };
    w.__frames = [];
    w.__sampling = true;
    const tick = () => {
      const svg = Array.from(el.querySelectorAll("svg")).find((s) => s.getBoundingClientRect().width > 0);
      if (svg) {
        const shapes = Array.from(svg.querySelectorAll<SVGGeometryElement>("path, circle, line, polyline"));
        const opacity = Math.min(...shapes.map((s) => Number(getComputedStyle(s).opacity)));
        // Motion draws a stroke with a dash pattern; at rest there is none, or it is full.
        const drawn = shapes.every((s) => {
          const dash = s.getAttribute("stroke-dasharray");
          return !dash || Number(dash.split(/[ ,]+/)[0]) >= 0.999;
        });
        // A part turns or moves with a transform; at rest it has none.
        const still = Array.from(svg.querySelectorAll("[data-part]")).every((part) => {
          const transform = getComputedStyle(part).transform;
          return transform === "none" || new DOMMatrix(transform).isIdentity;
        });
        const box = el.getBoundingClientRect();
        const icon = svg.getBoundingClientRect();
        const inside =
          icon.left >= box.left - 0.5 &&
          icon.right <= box.right + 0.5 &&
          icon.top >= box.top - 0.5 &&
          icon.bottom <= box.bottom + 0.5;
        w.__frames.push({ opacity, drawn, still, inside });
      }
      if (w.__sampling) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
  await act();
  await page.waitForTimeout(ms);
  return page.evaluate(() => {
    const w = window as unknown as { __frames: Frame[]; __sampling: boolean };
    w.__sampling = false;
    return w.__frames;
  });
}

const animated = (frames: Frame[]) => frames.some((f) => f.opacity < 0.99 || !f.drawn || !f.still);

test("the theme toggle animates the incoming icon, both ways, and ends at rest", async ({ page }) => {
  await page.goto("/docs");
  await expect(page.locator("html")).toHaveAttribute("data-theme", /dark|light/);
  const start = await page.locator("html").getAttribute("data-theme");
  const other = start === "light" ? "dark" : "light";

  // Nothing moves on load: the icon is already at rest.
  const idle = await sampleWhile(page, toggle(page), async () => {}, 300);
  expect(animated(idle)).toBe(false);

  for (const theme of [other, start]) {
    const frames = await sampleWhile(page, toggle(page), () => toggle(page).click());
    await expect(page.locator("html")).toHaveAttribute("data-theme", theme!);
    expect(animated(frames)).toBe(true);
    expect(frames.every((f) => f.inside)).toBe(true);
    const last = frames.at(-1)!;
    expect(last.opacity).toBeGreaterThan(0.99);
    expect(last.drawn).toBe(true);
    expect(last.still).toBe(true);
  }
});

// The arrow link and the copy check are the library's arrow-right and check.
test("the landing's Browse icons arrow travels when the button is hovered, and ends at rest", async ({ page }) => {
  await page.goto("/");
  const cta = page.getByRole("main").getByRole("link", { name: "Browse icons" }).first();
  await expect(cta.locator("svg")).toBeVisible();
  const frames = await sampleWhile(page, cta, () => cta.hover());
  expect(animated(frames)).toBe(true);
  expect(frames.every((f) => f.inside)).toBe(true);
  const last = frames.at(-1)!;
  expect(last.drawn && last.still).toBe(true);
});

test("the copy button's check is written when the copy lands, and ends whole", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/");
  const copy = page.getByRole("button", { name: /^Cop(y|ied) install command$/ }).last();
  await copy.scrollIntoViewIfNeeded();
  const frames = await sampleWhile(page, copy, () => copy.click(), 1000);
  await expect(copy).toContainText("Copied");
  expect(animated(frames)).toBe(true);
  expect(frames.at(-1)!.drawn).toBe(true);
});

// Copy -> Copied -> Copy: the button sits at the end of its bar, so a label that
// changed its width would slide it left on the copy and back 1.6 s later, with
// nothing the visitor did to explain the second move.
test("the copy button keeps its box through Copied and back", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/");
  const copy = page.getByRole("button", { name: /^Cop(y|ied) install command$/ }).last();
  await copy.scrollIntoViewIfNeeded();
  const before = (await copy.boundingBox())!;
  await copy.click();
  await expect(copy).toHaveAccessibleName("Copied install command");
  const during = (await copy.boundingBox())!;
  await expect(copy).toHaveAccessibleName("Copy install command", { timeout: 3000 });
  const after = (await copy.boundingBox())!;
  for (const box of [during, after]) {
    expect(box.x).toBeCloseTo(before.x, 0);
    expect(box.width).toBeCloseTo(before.width, 0);
  }
});

for (const theme of ["light", "dark"] as const) {
  test(`interface icons are drawn in the library style and visible in the ${theme} theme`, async ({ page }) => {
    await page.addInitScript((t) => localStorage.setItem("quiver-theme", t), theme);
    for (const path of ["/", "/icons", "/icons/bell", "/docs"]) {
      await page.goto(path);
      await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
      const icons = await page.locator("svg[aria-hidden='true'][stroke-width='1.5']").evaluateAll((svgs) =>
        svgs
          .filter((svg) => svg.getBoundingClientRect().width > 0)
          .map((svg) => {
            // The icon's ink against the nearest painted background behind it.
            let el: Element | null = svg;
            let bg = "rgba(0, 0, 0, 0)";
            while (el && (bg === "rgba(0, 0, 0, 0)" || bg === "transparent")) {
              bg = getComputedStyle(el).backgroundColor;
              el = el.parentElement;
            }
            return { ink: getComputedStyle(svg).color, bg, shapes: svg.querySelectorAll("*").length };
          }),
      );
      expect(icons.length, path).toBeGreaterThan(0);
      for (const icon of icons) {
        expect(icon.shapes, path).toBeGreaterThan(0);
        expect(icon.ink, path).not.toBe(icon.bg);
      }
    }
  });
}

test.describe("with reduced motion", () => {
  test.use({ reducedMotion: "reduce" });

  test("the theme toggle switches without animating its icon", async ({ page }) => {
    await page.goto("/docs");
    const before = await page.locator("html").getAttribute("data-theme");
    const frames = await sampleWhile(page, toggle(page), () => toggle(page).click(), 500);
    await expect(page.locator("html")).not.toHaveAttribute("data-theme", before!);
    expect(frames.length).toBeGreaterThan(0);
    expect(animated(frames)).toBe(false);
  });

  test("the landing arrow stays still on hover, and the copy check just appears", async ({ page, context }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await page.goto("/");
    const cta = page.getByRole("main").getByRole("link", { name: "Browse icons" }).first();
    const hovered = await sampleWhile(page, cta, () => cta.hover(), 500);
    expect(hovered.length).toBeGreaterThan(0);
    expect(animated(hovered)).toBe(false);
    const copy = page.getByRole("button", { name: /^Cop(y|ied) install command$/ }).last();
    await copy.scrollIntoViewIfNeeded();
    const copied = await sampleWhile(page, copy, () => copy.click(), 600);
    await expect(copy).toContainText("Copied");
    expect(animated(copied)).toBe(false);
  });
});

test.describe("on a phone", () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

  test("tapping the theme toggle animates it inside the button", async ({ page }) => {
    await page.goto("/icons");
    const frames = await sampleWhile(page, toggle(page), () => toggle(page).tap());
    expect(animated(frames)).toBe(true);
    expect(frames.every((f) => f.inside)).toBe(true);
  });
});
