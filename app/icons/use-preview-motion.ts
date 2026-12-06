"use client";
// The page's one motion table (see ./preview-motions.ts), and the hook a tile
// reads its own motion through.
import { useSyncExternalStore } from "react";
import { createJsonStore } from "@/lib/lazy-store";
import { PREVIEW_MOTIONS_PATH, type PreviewMotion, type PreviewMotions } from "./preview-motions";

// A fetch cache of build output, not faked persistence (site rule 4).
const store = createJsonStore<PreviewMotions>(PREVIEW_MOTIONS_PATH);

/** Starts loading the motion table (a no-op once it is loaded or on its way). */
export function loadPreviewMotions(): Promise<PreviewMotions> {
  return store.load();
}

/** An icon's preview motion, once the table has loaded (undefined before, and on the server). */
export function usePreviewMotion(name: string): PreviewMotion | undefined {
  return useSyncExternalStore(
    store.subscribe,
    () => store.get()?.[name],
    () => undefined,
  );
}
