"use client";
import { useSyncExternalStore } from "react";
import { PACKAGE_MANAGERS, type PackageManager } from "./index";

// The package manager is a visitor preference shared by every command on the
// site (the editor's install tabs and the landing walkthrough), remembered
// across visits. Storage can be missing or throw (a private window, blocked
// site data), so it falls back to memory.
const KEY = "quiver:package-manager";
let current: PackageManager | null = null;
const listeners = new Set<() => void>();

function get(): PackageManager {
  if (current) return current;
  try {
    const stored = localStorage.getItem(KEY);
    current = PACKAGE_MANAGERS.find((pm) => pm === stored) ?? "npm";
  } catch {
    current = "npm";
  }
  return current;
}

export function setPackageManager(next: PackageManager) {
  current = next;
  try {
    localStorage.setItem(KEY, next);
  } catch {}
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** The visitor's package manager (npm in the server render, until hydration). */
export function usePackageManager(): PackageManager {
  return useSyncExternalStore(subscribe, get, () => "npm" as const);
}
