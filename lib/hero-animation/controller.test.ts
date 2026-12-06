import { describe, expect, it } from "vitest";
import { startHeroAnimation, type HeroAnimationEnv, type HeroRuntime, type HeroStatus } from "./controller";

/** A switch the controller can read and subscribe to, flipped by the test. */
function signal(initial: boolean) {
  let value = initial;
  const listeners = new Set<() => void>();
  return {
    get: () => value,
    subscribe: (fn: () => void) => {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    set(next: boolean) {
      value = next;
      listeners.forEach((fn) => fn());
    },
    get listeners() {
      return listeners.size;
    },
  };
}

/** A fake runtime that records what the controller asked of it. */
function fakeRuntime() {
  let drawn: (() => void) | null = null;
  const runtime = {
    playing: false,
    dark: null as boolean | null,
    cleanedUp: false,
    play: () => void (runtime.playing = true),
    pause: () => void (runtime.playing = false),
    setDark: (dark: boolean) => void (runtime.dark = dark),
    onFirstFrame: (fn: () => void) => void (drawn = fn),
    cleanup: () => void (runtime.cleanedUp = true),
    drawFirstFrame: () => drawn?.(),
  };
  return runtime satisfies HeroRuntime;
}

function setup({ reduced = false, hidden = false, onScreen = true, dark = false } = {}) {
  const reducedMotion = signal(reduced);
  const tabHidden = signal(hidden);
  const visible = signal(onScreen);
  const theme = signal(dark);
  let painted: (() => void) | null = null;
  const loads: { resolve: (r: HeroRuntime) => void; reject: (e: Error) => void }[] = [];
  const statuses: HeroStatus[] = [];
  const env: HeroAnimationEnv = {
    reducedMotion: { matches: reducedMotion.get, subscribe: reducedMotion.subscribe },
    tabHidden: { matches: tabHidden.get, subscribe: tabHidden.subscribe },
    onScreen: { matches: visible.get, subscribe: visible.subscribe },
    dark: { matches: theme.get, subscribe: theme.subscribe },
    afterFirstPaint: (fn) => {
      painted = fn;
      return () => void (painted = null);
    },
    load: () => new Promise((resolve, reject) => loads.push({ resolve, reject })),
    onStatus: (s) => statuses.push(s),
  };
  return {
    env,
    reducedMotion,
    tabHidden,
    visible,
    theme,
    loads,
    statuses,
    paint: () => painted?.(),
    get paintScheduled() {
      return painted !== null;
    },
  };
}

/** Lets the load promise's continuation run. */
const flush = () => new Promise((r) => setTimeout(r, 0));

describe("startHeroAnimation", () => {
  it("under reduced motion keeps the poster and never loads the runtime", async () => {
    const t = setup({ reduced: true });
    startHeroAnimation(t.env);
    t.paint();
    await flush();
    expect(t.paintScheduled).toBe(false);
    expect(t.loads).toHaveLength(0);
    expect(t.statuses).toEqual([]);
  });

  it("loads the runtime only after the first paint", async () => {
    const t = setup();
    startHeroAnimation(t.env);
    expect(t.loads).toHaveLength(0);
    t.paint();
    expect(t.loads).toHaveLength(1);
  });

  it("plays in the site's theme, and shows the canvas only once its first frame has drawn", async () => {
    const t = setup({ dark: true });
    startHeroAnimation(t.env);
    t.paint();
    expect(t.statuses).toEqual(["loading"]);
    const runtime = fakeRuntime();
    t.loads[0].resolve(runtime);
    await flush();
    expect(runtime.dark).toBe(true);
    expect(runtime.playing).toBe(true);
    expect(t.statuses).toEqual(["loading"]);
    runtime.drawFirstFrame();
    expect(t.statuses).toEqual(["loading", "playing"]);
  });

  it("pauses while the hero is offscreen or the tab is hidden, and resumes when both are back", async () => {
    const t = setup();
    startHeroAnimation(t.env);
    t.paint();
    const runtime = fakeRuntime();
    t.loads[0].resolve(runtime);
    await flush();
    t.visible.set(false);
    expect(runtime.playing).toBe(false);
    t.tabHidden.set(true);
    t.visible.set(true);
    expect(runtime.playing).toBe(false);
    t.tabHidden.set(false);
    expect(runtime.playing).toBe(true);
  });

  it("follows the site theme live", async () => {
    const t = setup({ dark: false });
    startHeroAnimation(t.env);
    t.paint();
    const runtime = fakeRuntime();
    t.loads[0].resolve(runtime);
    await flush();
    expect(runtime.dark).toBe(false);
    t.theme.set(true);
    expect(runtime.dark).toBe(true);
    t.theme.set(false);
    expect(runtime.dark).toBe(false);
  });

  it("on stop, cleans up the runtime and stops listening", async () => {
    const t = setup();
    const stop = startHeroAnimation(t.env);
    t.paint();
    const runtime = fakeRuntime();
    t.loads[0].resolve(runtime);
    await flush();
    stop();
    expect(runtime.cleanedUp).toBe(true);
    expect([t.visible, t.tabHidden, t.theme, t.reducedMotion].map((s) => s.listeners)).toEqual([0, 0, 0, 0]);
  });

  it("on stop before the first paint, never loads", () => {
    const t = setup();
    const stop = startHeroAnimation(t.env);
    stop();
    expect(t.paintScheduled).toBe(false);
  });

  it("cleans up a runtime that finishes loading after stop, without playing it", async () => {
    const t = setup();
    const stop = startHeroAnimation(t.env);
    t.paint();
    stop();
    const runtime = fakeRuntime();
    t.loads[0].resolve(runtime);
    await flush();
    expect(runtime.cleanedUp).toBe(true);
    expect(runtime.playing).toBe(false);
  });

  it("turning reduced motion on tears the animation down to the poster", async () => {
    const t = setup();
    startHeroAnimation(t.env);
    t.paint();
    const runtime = fakeRuntime();
    t.loads[0].resolve(runtime);
    await flush();
    runtime.drawFirstFrame();
    t.reducedMotion.set(true);
    expect(runtime.cleanedUp).toBe(true);
    expect(t.statuses.at(-1)).toBe("poster");
  });

  it("turning reduced motion off loads the animation after all", async () => {
    const t = setup({ reduced: true });
    startHeroAnimation(t.env);
    t.reducedMotion.set(false);
    t.paint();
    expect(t.loads).toHaveLength(1);
  });

  it("turning reduced motion on mid-load drops the runtime when it arrives", async () => {
    const t = setup();
    startHeroAnimation(t.env);
    t.paint();
    t.reducedMotion.set(true);
    const runtime = fakeRuntime();
    t.loads[0].resolve(runtime);
    await flush();
    expect(runtime.cleanedUp).toBe(true);
    expect(runtime.playing).toBe(false);
    expect(t.statuses.at(-1)).toBe("poster");
  });

  it("keeps the poster if the runtime fails to load", async () => {
    const t = setup();
    startHeroAnimation(t.env);
    t.paint();
    t.loads[0].reject(new Error("offline"));
    await flush();
    expect(t.statuses).toEqual(["loading", "poster"]);
  });

  it("stays paused if it finishes loading while the hero is offscreen", async () => {
    const t = setup({ onScreen: false });
    startHeroAnimation(t.env);
    t.paint();
    const runtime = fakeRuntime();
    t.loads[0].resolve(runtime);
    await flush();
    expect(runtime.playing).toBe(false);
    t.visible.set(true);
    expect(runtime.playing).toBe(true);
  });
});
