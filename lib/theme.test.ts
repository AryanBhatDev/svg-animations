// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, renderHook } from "@testing-library/react";
import { getTheme, setTheme, themeScript } from "./theme";
import { useTheme } from "./use-theme";

describe("themeScript (runs in <head> before first paint)", () => {
  let light = false;
  let listeners: (() => void)[] = [];
  const setSystem = (isLight: boolean) => {
    light = isLight;
    listeners.forEach((fn) => fn());
  };
  const run = () => new Function(themeScript)();

  beforeEach(() => {
    light = false;
    listeners = [];
    localStorage.clear();
    document.documentElement.setAttribute("data-theme", "dark");
    vi.stubGlobal("requestAnimationFrame", (cb: FrameRequestCallback) => cb(0));
    vi.stubGlobal("matchMedia", (query: string) => ({
      get matches() {
        return query === "(prefers-color-scheme: light)" && light;
      },
      addEventListener: (_: string, fn: () => void) => listeners.push(fn),
    }));
  });
  afterEach(() => vi.unstubAllGlobals());

  it("with no saved choice, follows a light system", () => {
    light = true;
    run();
    expect(getTheme()).toBe("light");
  });

  it("with no saved choice, follows a dark system", () => {
    run();
    expect(getTheme()).toBe("dark");
  });

  it("a saved choice wins over the system", () => {
    light = true;
    localStorage.setItem("quiver-theme", "dark");
    run();
    expect(getTheme()).toBe("dark");
  });

  it("follows the system live while nothing is saved, and stops once a choice is saved", () => {
    run();
    setSystem(true);
    expect(getTheme()).toBe("light");
    setSystem(false);
    expect(getTheme()).toBe("dark");
    setTheme("dark");
    setSystem(true);
    expect(getTheme()).toBe("dark");
  });

  it("the browser's theme-color tags wear the site's theme, not the system's, through every switch", async () => {
    document.head.innerHTML =
      '<meta name="theme-color" content="#000000" media="(prefers-color-scheme: dark)">' +
      '<meta name="theme-color" content="#ffffff" media="(prefers-color-scheme: light)">';
    const colors = () => Array.from(document.querySelectorAll('meta[name="theme-color"]'), (m) => m.getAttribute("content"));
    light = true;
    localStorage.setItem("quiver-theme", "dark");
    run();
    expect(colors()).toEqual(["#000000", "#000000"]);
    setTheme("light");
    await Promise.resolve(); // MutationObserver callbacks run as microtasks.
    expect(colors()).toEqual(["#ffffff", "#ffffff"]);
    // A client-side navigation re-renders the viewport tags with the served values.
    document.head.insertAdjacentHTML(
      "beforeend",
      '<meta name="theme-color" content="#000000" media="(prefers-color-scheme: dark)">',
    );
    await Promise.resolve();
    expect(colors()).toEqual(["#ffffff", "#ffffff", "#ffffff"]);
    document.head.innerHTML = "";
  });
});

describe("setTheme", () => {
  let frames: FrameRequestCallback[] = [];
  const nextFrame = () => {
    const queued = frames;
    frames = [];
    queued.forEach((cb) => cb(0));
  };

  beforeEach(() => {
    frames = [];
    vi.stubGlobal("requestAnimationFrame", (cb: FrameRequestCallback) => frames.push(cb));
    document.documentElement.removeAttribute("data-theme");
    document.documentElement.className = "";
  });
  afterEach(() => {
    // Let any swap still in flight finish, as the browser would.
    nextFrame();
    nextFrame();
    vi.unstubAllGlobals();
  });

  it("keeps transitions held until the last of two quick swaps has painted", () => {
    setTheme("light");
    nextFrame();
    setTheme("dark");
    nextFrame();
    expect(document.documentElement.classList.contains("theme-swap")).toBe(true);
    nextFrame();
    expect(document.documentElement.classList.contains("theme-swap")).toBe(false);
  });

  it("switches the theme and remembers it", () => {
    setTheme("light");
    expect(getTheme()).toBe("light");
    expect(localStorage.getItem("quiver-theme")).toBe("light");
  });

  it("holds every transition off for the swap frame, then lets them run again", () => {
    setTheme("light");
    const html = document.documentElement;
    expect(html.classList.contains("theme-swap")).toBe(true);
    nextFrame();
    expect(html.classList.contains("theme-swap")).toBe(true);
    nextFrame();
    expect(html.classList.contains("theme-swap")).toBe(false);
  });
});

describe("useTheme", () => {
  it("reads the page's theme and follows every change to it", async () => {
    vi.stubGlobal("requestAnimationFrame", (cb: FrameRequestCallback) => cb(0));
    document.documentElement.setAttribute("data-theme", "dark");
    const { result } = renderHook(() => useTheme());
    expect(result.current).toBe("dark");
    await act(async () => setTheme("light"));
    expect(result.current).toBe("light");
    vi.unstubAllGlobals();
  });
});
