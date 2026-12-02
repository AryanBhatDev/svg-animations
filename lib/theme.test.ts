// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getTheme, setTheme } from "./theme";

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
