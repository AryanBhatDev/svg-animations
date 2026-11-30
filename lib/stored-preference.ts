"use client";
import { useSyncExternalStore } from "react";

/**
 * A visitor preference (one of `values`), shared by every component that reads
 * it and remembered across visits in localStorage under `key`. Storage can be
 * missing or throw (a private window, blocked site data), so it falls back to
 * memory. The server render, and the first client render, use `fallback`.
 */
export function createStoredPreference<T extends string>(key: string, values: readonly T[], fallback: T) {
  let current: T | null = null;
  const listeners = new Set<() => void>();

  function get(): T {
    if (current) return current;
    try {
      const stored = localStorage.getItem(key);
      current = values.find((value) => value === stored) ?? fallback;
    } catch {
      current = fallback;
    }
    return current;
  }

  function set(next: T) {
    current = next;
    try {
      localStorage.setItem(key, next);
    } catch {}
    listeners.forEach((listener) => listener());
  }

  function subscribe(listener: () => void) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  }

  /** The preference (`fallback` in the server render, until hydration). */
  function use(): T {
    return useSyncExternalStore(subscribe, get, () => fallback);
  }

  return { use, set };
}
