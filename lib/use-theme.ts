"use client";
import { useSyncExternalStore } from "react";
import { DEFAULT_THEME, getTheme, subscribeTheme, type Theme } from "./theme";

// Apart from lib/theme.ts, which server components import for the head script.

/** The page's theme, kept current with <html data-theme>; the server renders DEFAULT_THEME. */
export function useTheme(): Theme {
  return useSyncExternalStore(subscribeTheme, getTheme, () => DEFAULT_THEME);
}
