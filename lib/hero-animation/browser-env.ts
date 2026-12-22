import { getTheme, subscribeTheme } from "@/lib/theme";
import type { Condition, HeroAnimationEnv, HeroStatus } from "./controller";

/** A media query as a Condition. */
function mediaCondition(query: string): Condition {
  const list = matchMedia(query);
  return {
    matches: () => list.matches,
    subscribe: (fn) => {
      list.addEventListener("change", fn);
      return () => list.removeEventListener("change", fn);
    },
  };
}

/** Whether any part of `element` is in the viewport. */
function onScreenCondition(element: Element): Condition {
  // Assume on screen until the observer's first report: the hero is at the top.
  let visible = true;
  const listeners = new Set<() => void>();
  const observer = new IntersectionObserver(([entry]) => {
    if (!entry || entry.isIntersecting === visible) return;
    visible = entry.isIntersecting;
    listeners.forEach((fn) => fn());
  });
  observer.observe(element);
  return {
    matches: () => visible,
    subscribe: (fn) => {
      listeners.add(fn);
      return () => {
        listeners.delete(fn);
        if (listeners.size === 0) observer.disconnect();
      };
    },
  };
}

const tabHidden: Condition = {
  matches: () => document.visibilityState === "hidden",
  subscribe: (fn) => {
    document.addEventListener("visibilitychange", fn);
    return () => document.removeEventListener("visibilitychange", fn);
  },
};

const dark: Condition = {
  matches: () => getTheme() === "dark",
  subscribe: subscribeTheme,
};

/**
 * Runs `fn` once the page has loaded and the browser is idle, so the runtime's
 * download never competes with the first paint or the page's own resources.
 */
function afterFirstPaint(fn: () => void): () => void {
  let cancelled = false;
  let idle = 0;
  const schedule = () => {
    if (cancelled) return;
    idle =
      typeof requestIdleCallback === "function"
        ? requestIdleCallback(fn, { timeout: 2000 })
        : window.setTimeout(fn, 200);
  };
  if (document.readyState === "complete") schedule();
  else window.addEventListener("load", schedule, { once: true });
  return () => {
    cancelled = true;
    window.removeEventListener("load", schedule);
    if (typeof cancelIdleCallback === "function") cancelIdleCallback(idle);
    else clearTimeout(idle);
  };
}

/** The real page around the hero's canvas. */
export function browserEnv(canvas: HTMLCanvasElement, onStatus: (status: HeroStatus) => void): HeroAnimationEnv {
  return {
    reducedMotion: mediaCondition("(prefers-reduced-motion: reduce)"),
    tabHidden,
    onScreen: onScreenCondition(canvas),
    dark,
    afterFirstPaint,
    load: () => import("./load-runtime").then((m) => m.loadHeroRuntime(canvas)),
    onStatus,
  };
}
