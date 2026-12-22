import { heroAssets } from "./assets";
import type { HeroRuntime } from "./controller";
import type { FromWorker, ToWorker } from "./worker-messages";

/** The canvas's size on screen, in device pixels. */
function deviceSize(canvas: HTMLCanvasElement) {
  const { width, height } = canvas.getBoundingClientRect();
  const dpr = window.devicePixelRatio || 1;
  return { width: Math.round(width * dpr), height: Math.round(height * dpr) };
}

function observeSize(canvas: HTMLCanvasElement, resize: (width: number, height: number) => void) {
  const observer = new ResizeObserver(() => {
    const { width, height } = deviceSize(canvas);
    if (width && height) resize(width, height);
  });
  observer.observe(canvas);
  return () => observer.disconnect();
}

/**
 * A canvas hands its drawing to a worker once and for good, so its worker is
 * kept with it: a later load (reduced motion turned off again) reuses both.
 */
const workers = new WeakMap<HTMLCanvasElement, Worker>();

function workerFor(canvas: HTMLCanvasElement): Worker {
  const existing = workers.get(canvas);
  if (existing) return existing;
  const worker = new Worker(new URL("./hero.worker.ts", import.meta.url), { type: "module" });
  const offscreen = canvas.transferControlToOffscreen();
  worker.postMessage({ type: "canvas", canvas: offscreen } satisfies ToWorker, [offscreen]);
  workers.set(canvas, worker);
  return worker;
}

/** The animation in a worker; the page only sends it what to do. */
function loadInWorker(canvas: HTMLCanvasElement): Promise<HeroRuntime> {
  const worker = workerFor(canvas);
  const send = (message: ToWorker) => worker.postMessage(message);
  return new Promise((resolve, reject) => {
    let drawn = false;
    let onDrawn: (() => void) | null = null;
    const listening = new AbortController();
    const { signal } = listening;
    const stopResizing = observeSize(canvas, (width, height) => send({ type: "resize", width, height }));
    const cleanup = () => {
      listening.abort();
      stopResizing();
      send({ type: "cleanup" });
      // Gone from the page (not just resting on the poster): free the worker.
      setTimeout(() => {
        if (canvas.isConnected) return;
        worker.terminate();
        workers.delete(canvas);
      });
    };
    const fail = () => {
      cleanup();
      reject(new Error("The hero animation failed to load"));
    };
    worker.addEventListener("error", fail, { signal });
    worker.addEventListener(
      "message",
      ({ data }: MessageEvent<FromWorker>) => {
        if (data.type === "failed") fail();
        else if (data.type === "first-frame") {
          drawn = true;
          onDrawn?.();
        } else {
          resolve({
            play: () => send({ type: "play" }),
            pause: () => send({ type: "pause" }),
            setDark: (dark) => send({ type: "dark", dark }),
            onFirstFrame: (fn) => {
              if (drawn) fn();
              else onDrawn = fn;
            },
            cleanup,
          });
        }
      },
      { signal },
    );
    send({ type: "load", assets: heroAssets(), ...deviceSize(canvas) });
  });
}

/** The animation on the page itself, for browsers whose workers can't draw. */
async function loadOnPage(canvas: HTMLCanvasElement): Promise<HeroRuntime> {
  const { loadHeroScene } = await import("./rive-runtime");
  const scene = await loadHeroScene(canvas, heroAssets());
  const { width, height } = deviceSize(canvas);
  scene.resize(width, height);
  const stopResizing = observeSize(canvas, scene.resize);
  return {
    ...scene,
    cleanup: () => {
      stopResizing();
      scene.cleanup();
    },
  };
}

/** Whether a worker can own `canvas` and draw 2D frames to it (Chrome, Firefox, Safari 17+). */
function workerCanDraw(canvas: HTMLCanvasElement): boolean {
  if (typeof Worker === "undefined" || typeof OffscreenCanvas === "undefined") return false;
  if (typeof canvas.transferControlToOffscreen !== "function") return false;
  return new OffscreenCanvas(1, 1).getContext("2d") !== null;
}

/** Loads the hero's animation into `canvas`; resolves once it can play, paused. */
export function loadHeroRuntime(canvas: HTMLCanvasElement): Promise<HeroRuntime> {
  return workerCanDraw(canvas) ? loadInWorker(canvas) : loadOnPage(canvas);
}
