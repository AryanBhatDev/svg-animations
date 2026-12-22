import type { HeroAssets } from "./assets";

/** What the page asks of the hero's worker. */
export type ToWorker =
  | { type: "canvas"; canvas: OffscreenCanvas }
  | { type: "load"; assets: HeroAssets; width: number; height: number }
  | { type: "resize"; width: number; height: number }
  | { type: "dark"; dark: boolean }
  | { type: "play" | "pause" | "cleanup" };

/** What the worker reports back. */
export type FromWorker = { type: "loaded" | "failed" | "first-frame" };
