import { expect, test } from "@playwright/test";

// The landing page: the hero's visual slot, the live demos (the walkthrough's
// install command follows the picks), and the page never scrolls sideways.

test("the walkthrough's install command follows the trigger you pick", async ({ page }) => {
  await page.goto("/");
  const walkthrough = page.locator("#how-it-works");
  const command = walkthrough.getByLabel("Install command");
  // The icon's own defaults install by name.
  await expect(walkthrough.getByRole("group", { name: "Icon" }).getByRole("button", { name: "bell", exact: true })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await expect(command).toContainText(/quiver-svg@latest add bell$/);

  // A tuned one installs from its editor link.
  await walkthrough.getByRole("group", { name: "Trigger" }).getByRole("button", { name: "Click" }).click();
  await expect(command).toContainText(/quiver-svg@latest add "\S+\/icons\/bell\?trigger=click"$/);

  await walkthrough.getByRole("group", { name: "Package manager" }).getByRole("button", { name: "pnpm" }).click();
  await expect(command).toContainText(/^\$?\s*pnpm dlx quiver-svg@latest add/);
});

test("the walkthrough's package manager is the editor's too, and is remembered", async ({ page }) => {
  await page.goto("/");
  const walkthrough = page.locator("#how-it-works");
  await walkthrough.getByRole("group", { name: "Package manager" }).getByRole("button", { name: "bun" }).click();
  await page.goto("/icons/bell");
  const cli = page.getByRole("region", { name: "Code", exact: true }).getByRole("tabpanel", { name: "CLI" });
  await expect(cli.getByLabel("Install command", { exact: true })).toHaveText(/^bunx --bun quiver-svg@latest add/);
  await page.goto("/");
  await expect(walkthrough.getByLabel("Install command")).toContainText(/bunx --bun quiver-svg@latest add/);
});

for (const [width, height] of [
  [1440, 900],
  [390, 844],
]) {
  test(`the close and the footer share the last screen at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto("/");
    const close = page.locator("#get-started");
    // The last screen ends on an action: one primary (its own view, apart from the hero's).
    await expect(close.locator(".btn-primary")).toHaveCount(1);
    await expect(close.getByRole("link", { name: "Find an icon" })).toHaveAttribute("href", "/icons");
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    const footer = page.getByRole("contentinfo");
    await expect
      .poll(async () => {
        const [c, f] = [(await close.boundingBox())!, (await footer.boundingBox())!];
        return Math.round(c.height + f.height);
      })
      .toBeGreaterThanOrEqual(height - 1);
    // On a wide screen nothing is left over: the footer ends at the screen's bottom edge.
    if (width >= 640) {
      const [c, f] = [(await close.boundingBox())!, (await footer.boundingBox())!];
      expect(Math.abs(c.height + f.height - height)).toBeLessThanOrEqual(1);
    }
  });
}

test("the walkthrough's manual tab shows the generated component", async ({ page }) => {
  await page.goto("/");
  const walkthrough = page.locator("#how-it-works");
  await walkthrough.getByRole("group", { name: "How to install" }).getByRole("button", { name: "Manual" }).click();
  await expect(walkthrough.getByLabel("BellIcon.tsx, the generated component")).toContainText(
    "export const BellIcon = forwardRef",
  );
});

// The hero keeps one fixed-size box for its visual (the Rive how-to animation,
// #57), with a static poster in it from the first paint, so nothing moves.
for (const [width, height, expected] of [
  // The artboard's window is 420 of its 564 px, sized to fill the column
  // (564 px at 1440, 350 px at 390); the slot's margin around it is clear.
  [1440, 900, { width: 757.4, height: 568 }],
  [390, 844, { width: 470, height: 352.5 }],
] as const) {
  test(`the hero's visual slot is ${expected.width} x ${expected.height} from the first paint at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto("/", { waitUntil: "load" });
    const slot = page.locator("[data-hero-visual]");
    const first = (await slot.boundingBox())!;
    await page.waitForLoadState("networkidle");
    const settled = (await slot.boundingBox())!;
    for (const box of [first, settled]) {
      expect(box.width).toBeCloseTo(expected.width, 0);
      expect(box.height).toBeCloseTo(expected.height, 0);
    }
    // Nothing on the first screen shifted while the page loaded and hydrated.
    const shift = await page.evaluate(
      () =>
        new Promise<number>((resolve) => {
          let total = 0;
          new PerformanceObserver((list) => {
            for (const e of list.getEntries() as unknown as { value: number }[]) total += e.value;
          }).observe({ type: "layout-shift", buffered: true });
          setTimeout(() => resolve(total), 300);
        }),
    );
    expect(shift).toBeLessThan(0.001);
  });
}

// The Rive how-to animation (#57): a poster in the site's theme fills the slot
// from the first paint; the self-hosted runtime loads after it and the canvas
// fades in once it has drawn. Under reduced motion the poster is all there is.
for (const theme of ["light", "dark"] as const) {
  test(`the hero's poster fills the slot in the ${theme} theme`, async ({ page }) => {
    await page.addInitScript((t) => localStorage.setItem("quiver-theme", t), theme);
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/", { waitUntil: "load" });
    const [slot, poster] = [page.locator("[data-hero-visual]"), page.locator("[data-hero-poster]")];
    await expect(poster).toBeVisible();
    // Edge to edge: the slot draws no frame of its own.
    const [s, p] = [(await slot.boundingBox())!, (await poster.boundingBox())!];
    expect(p.width).toBeCloseTo(s.width, 0);
    expect(p.height).toBeCloseTo(s.height, 0);
    expect(await poster.evaluate((el) => getComputedStyle(el).backgroundImage)).toMatch(new RegExp(`quiver-hero-poster-${theme}\\.[\\w-]+\\.webp`));
    // The image itself arrived (a broken URL would leave the slot blank).
    const loaded = await poster.evaluate(async (el) => {
      const url = getComputedStyle(el).backgroundImage.slice(5, -2);
      const img = new Image();
      img.src = url;
      await img.decode();
      return img.naturalWidth;
    });
    expect(loaded).toBe(1512);
  });
}

test("under reduced motion the hero shows only its poster and never loads the runtime", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  const fetched: string[] = [];
  page.on("request", (r) => fetched.push(r.url()));
  await page.goto("/", { waitUntil: "load" });
  await page.waitForTimeout(3000);
  await expect(page.locator(".hero-canvas")).toHaveAttribute("data-status", "poster");
  await expect(page.locator(".hero-canvas")).toHaveCSS("opacity", "0");
  expect(fetched.filter((url) => /\.wasm|\.riv\b/.test(url))).toEqual([]);
});

test("in normal motion the animation loads from this site only and fades in over the poster", async ({ page }) => {
  const fetched: string[] = [];
  page.on("request", (r) => fetched.push(r.url()));
  await page.goto("/", { waitUntil: "load" });
  const canvas = page.locator(".hero-canvas");
  await expect(canvas).toHaveAttribute("data-status", "playing", { timeout: 20_000 });
  await expect(canvas).toHaveCSS("opacity", "1");
  expect((await canvas.boundingBox())!.width).toBeCloseTo((await page.locator("[data-hero-visual]").boundingBox())!.width, 0);
  const origin = new URL(page.url()).origin;
  expect(fetched.filter((url) => /\.wasm|\.riv\b/.test(url)).map((url) => new URL(url).origin)).toEqual([origin, origin]);
  expect(fetched.filter((url) => !url.startsWith(origin) && !url.startsWith("data:"))).toEqual([]);
  // It plays: the drawing changes over time.
  const frame = () => canvas.evaluate((c: HTMLCanvasElement) => {
    const copy = new OffscreenCanvas(c.width, c.height).getContext("2d")!;
    copy.drawImage(c, 0, 0);
    return copy.getImageData(0, 0, c.width, c.height).data.join();
  });
  const first = await frame();
  await expect.poll(frame, { timeout: 5000 }).not.toBe(first);
});

// Whether the hero's canvas draws anything new over 1.5 s (longer than any
// hold in the loop), sampled every 250 ms.
async function heroMoving(page: import("@playwright/test").Page) {
  return page.locator(".hero-canvas").evaluate(async (c: HTMLCanvasElement) => {
    // A copy through 2D: a worker owns the canvas, so the page can't read it directly.
    const read = () => {
      const copy = new OffscreenCanvas(c.width, c.height).getContext("2d")!;
      copy.drawImage(c, 0, 0);
      return copy.getImageData(0, 0, c.width, c.height).data.join();
    };
    const seen = new Set<string>();
    for (let i = 0; i < 7; i++) {
      seen.add(read());
      await new Promise((r) => setTimeout(r, 250));
    }
    return seen.size > 1;
  });
}

test("the hero's animation pauses offscreen and in a hidden tab, and resumes", async ({ page }) => {
  await page.goto("/", { waitUntil: "load" });
  await expect(page.locator(".hero-canvas")).toHaveAttribute("data-status", "playing", { timeout: 20_000 });
  expect(await heroMoving(page)).toBe(true);

  await page.evaluate(() => scrollTo(0, document.body.scrollHeight));
  await page.waitForTimeout(300);
  expect(await heroMoving(page)).toBe(false);
  await page.evaluate(() => scrollTo(0, 0));
  await page.waitForTimeout(300);
  expect(await heroMoving(page)).toBe(true);

  const setHidden = (hidden: boolean) =>
    page.evaluate((h) => {
      Object.defineProperty(document, "visibilityState", { configurable: true, get: () => (h ? "hidden" : "visible") });
      document.dispatchEvent(new Event("visibilitychange"));
    }, hidden);
  await setHidden(true);
  await page.waitForTimeout(300);
  expect(await heroMoving(page)).toBe(false);
  await setHidden(false);
  await page.waitForTimeout(300);
  expect(await heroMoving(page)).toBe(true);
});

test("the hero's animation follows a live theme switch without reloading, and the page never shifts", async ({ page }) => {
  await page.addInitScript(() => {
    (window as unknown as { __cls: number }).__cls = 0;
    new PerformanceObserver((list) => {
      for (const e of list.getEntries() as unknown as { value: number }[]) (window as unknown as { __cls: number }).__cls += e.value;
    }).observe({ type: "layout-shift", buffered: true });
  });
  await page.goto("/", { waitUntil: "load" });
  const canvas = page.locator(".hero-canvas");
  await expect(canvas).toHaveAttribute("data-status", "playing", { timeout: 20_000 });
  const luminance = () =>
    canvas.evaluate((c: HTMLCanvasElement) => {
      // A copy through 2D: the runtime's own context may not be readable.
      const copy = document.createElement("canvas");
      [copy.width, copy.height] = [c.width, c.height];
      const ctx = copy.getContext("2d")!;
      ctx.drawImage(c, 0, 0);
      const { data } = ctx.getImageData(0, 0, c.width, c.height);
      let sum = 0;
      for (let i = 0; i < data.length; i += 4) sum += data[i];
      return sum / (data.length / 4);
    });
  expect(await luminance()).toBeLessThan(80); // the suite runs dark
  await page.getByRole("button", { name: /Switch to light theme/ }).click();
  await expect.poll(luminance, { timeout: 3000 }).toBeGreaterThan(180);
  await page.getByRole("button", { name: /Switch to dark theme/ }).click();
  await expect.poll(luminance, { timeout: 3000 }).toBeLessThan(80);
  expect(await page.evaluate(() => (window as unknown as { __cls: number }).__cls)).toBe(0);
});

// The runtime, the .riv and the poster never change under one URL: each is
// emitted with a content hash, so browsers and the CDN keep them for a year.
test("the hero's runtime, .riv and poster are content-hashed and cached for a year", async ({ page }) => {
  const responses: { url: string; cache: string }[] = [];
  page.on("response", (r) => {
    if (/\.(wasm|riv|webp)\b/.test(r.url())) responses.push({ url: r.url(), cache: r.headers()["cache-control"] ?? "" });
  });
  await page.goto("/", { waitUntil: "load" });
  await expect(page.locator(".hero-canvas")).toHaveAttribute("data-status", "playing", { timeout: 20_000 });
  for (const kind of ["wasm", "riv", "webp"]) {
    const hit = responses.filter((r) => r.url.includes(`.${kind}`));
    expect(hit.length, kind).toBeGreaterThan(0);
    for (const r of hit) {
      expect(new URL(r.url).pathname, kind).toMatch(/^\/_next\/static\/media\//);
      expect(r.cache, kind).toContain("max-age=31536000");
      expect(r.cache, kind).toContain("immutable");
    }
  }
});

// The artboard draws its own window (the product frame), so the slot around it
// adds no second one: no border, shadow or ground of its own, only a soft fade
// at its edges so the camera's pans never meet a hard clip line.
test("the hero's visual has one frame: the slot draws no border, shadow or ground", async ({ page }) => {
  await page.goto("/");
  const style = await page.locator("[data-hero-visual]").evaluate((el) => {
    const cs = getComputedStyle(el);
    return { border: cs.borderTopWidth, shadow: cs.boxShadow, bg: cs.backgroundColor, mask: cs.maskImage };
  });
  expect(style.border).toBe("0px");
  expect(style.shadow).toBe("none");
  expect(style.bg).toBe("rgba(0, 0, 0, 0)");
  expect(style.mask).toContain("gradient");
});

test("the hero's visual is decorative: hidden from assistive tech, nothing in it focusable", async ({ page }) => {
  await page.goto("/");
  const slot = page.locator("[data-hero-visual]");
  await expect(slot).toHaveAttribute("aria-hidden", "true");
  await expect(slot.locator("a, button, input, [tabindex]")).toHaveCount(0);
});

for (const width of [1440, 1024, 768, 390, 320]) {
  test(`no sideways scroll at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/");
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    expect(overflow).toBeLessThanOrEqual(0);
  });
}

for (const width of [390, 360, 320]) {
  test(`the install commands break only between tokens, or a URL after its slashes, at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/");
    const commands = page.locator("#how-it-works .walk-code--cli, #get-started pre");
    await expect(commands.first()).toBeVisible();
    expect(await commands.count()).toBeGreaterThanOrEqual(2);
    // Every whitespace-separated token of every command sits on one line: a
    // token that wraps (at the hyphen in quiver-svg, say) draws rects on two.
    // A URL token (a tuned share link) is checked piece by piece: it may break
    // after each slash of its path (CommandText's <wbr>), nowhere else.
    const broken = await commands.evaluateAll((pres) =>
      pres.flatMap((pre) => {
        const text = pre.textContent ?? "";
        const walker = document.createTreeWalker(pre, NodeFilter.SHOW_TEXT);
        const nodes: { node: Text; start: number }[] = [];
        let offset = 0;
        for (let n = walker.nextNode(); n; n = walker.nextNode()) {
          nodes.push({ node: n as Text, start: offset });
          offset += (n as Text).length;
        }
        const at = (i: number) => {
          const hit = nodes.findLast((x) => x.start <= i)!;
          return [hit.node, i - hit.start] as const;
        };
        const out: string[] = [];
        const pieces: { text: string; index: number }[] = [];
        for (const m of text.matchAll(/\S+/g)) {
          if (!m[0].includes("://")) {
            pieces.push({ text: m[0], index: m.index });
            continue;
          }
          const scheme = m[0].indexOf("://") + 3;
          for (const p of m[0].matchAll(/[^=/]*=|[^/]+\/?|\//g)) {
            // Before the host only "=" splits; "https://" stays one piece.
            const last = pieces.at(-1);
            if (p.index < scheme && last && last.index + last.text.length === m.index + p.index && !last.text.endsWith("=")) {
              last.text += p[0];
            } else pieces.push({ text: p[0], index: m.index + p.index });
          }
        }
        for (const m of pieces) {
          const range = document.createRange();
          range.setStart(...at(m.index));
          const [endNode, endOffset] = at(m.index + m.text.length - 1);
          range.setEnd(endNode, endOffset + 1);
          const tops = new Set([...range.getClientRects()].filter((r) => r.width > 0).map((r) => Math.round(r.top)));
          if (tops.size > 1) out.push(m.text);
        }
        return out;
      }),
    );
    expect(broken).toEqual([]);
  });
}

/** Words from the old product that must not reach a visitor. */
const RETIRED = /lucide|layer|preset|tier|famil|fallback|\bmodes?\b/i;

test("the landing describes the product it is: no retired words", async ({ page }) => {
  await page.goto("/");
  // The icon list names the `layers` icon on a line of its own; that's a catalog
  // name, not the old product's word.
  expect((await page.locator("main").innerText()).replace(/^layers$/gm, "")).not.toMatch(RETIRED);
  expect(await page.title()).not.toMatch(RETIRED);
});

test("every wall tile names what its icon's motion does", async ({ page }) => {
  await page.goto("/");
  const tiles = page.locator(".icon-wall a");
  const count = await tiles.count();
  expect(count).toBeGreaterThanOrEqual(12);
  for (let i = 0; i < count; i++) {
    // "<name>: <a sentence about its motion> Open in the editor" (a line may end in ? or !)
    expect(await tiles.nth(i).getAttribute("aria-label")).toMatch(/^[a-z-]+: [A-Z][^]*[.?!] Open in the editor$/);
  }
});

test("the wall shows a curated few and links to the whole library", async ({ page }) => {
  await page.goto("/");
  const motion = page.locator("#motion");
  await expect(motion.locator(".icon-wall a")).toHaveCount(24);
  await expect(motion.getByRole("link", { name: "See all 304 icons" })).toHaveAttribute("href", "/icons");
});

for (const width of [1440, 390]) {
  test(`the wall's wave and beat move nothing around them at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/");
    const wall = page.locator(".icon-wall");
    await wall.scrollIntoViewIfNeeded();
    const next = page.locator("#how-it-works");
    const before = (await next.boundingBox())!.y;
    // Through the wave and two beats.
    await page.waitForTimeout(3600);
    expect(Math.abs((await next.boundingBox())!.y - before)).toBeLessThanOrEqual(0.5);
    await expect(wall.locator("[data-current]")).toHaveCount(1);
  });
}

test("under reduced motion the wall starts paused and nothing plays by itself", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const motion = page.locator("#motion");
  await motion.locator(".icon-wall").scrollIntoViewIfNeeded();
  // The wall's only control offers Play; landing-loop.spec.ts covers starting it.
  await expect(motion.getByRole("button", { name: "Play the icon wall" })).toBeVisible();
  await page.waitForTimeout(3200);
  // The beat never moved the mark off the first tile.
  await expect(motion.locator(".wall-tile").first()).toHaveAttribute("data-current", "");
});

test("the motion-tuning slot shows one authored motion at three intensities", async ({ page }) => {
  await page.goto("/");
  const slot = page.locator("#motion-tuning");
  await expect(slot.getByRole("heading", { level: 2 })).toBeVisible();
  await expect(slot.getByRole("img", { name: /icon, intensity/ })).toHaveCount(3);
  await expect(slot.getByRole("link", { name: /in the editor/ })).toHaveAttribute("href", /^\/icons\/[a-z-]+$/);
});

for (const theme of ["light", "dark"] as const) {
  test(`the landing's icons stand out from the page in the ${theme} theme`, async ({ page }) => {
    await page.addInitScript((t) => localStorage.setItem("quiver-theme", t), theme);
    await page.goto("/");
    await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
    for (const icon of [page.locator(".wall-icon").first(), page.locator(".showcase-icon").first()]) {
      const [stroke, background] = await icon.evaluate((svg) => [
        getComputedStyle(svg).color,
        getComputedStyle(document.body).backgroundColor,
      ]);
      expect(stroke).not.toBe(background);
    }
  });
}

test("the landing states the library size and its categories", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("list", { name: "What you get" })).toContainText("304 original animated icons");
  await expect(page.locator("#motion")).toContainText("304 icons in 15 categories");
});
