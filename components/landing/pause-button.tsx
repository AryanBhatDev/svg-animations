"use client";
import { Pause, Play } from "lucide-react";
import { useState, useSyncExternalStore } from "react";

const QUERY = "(prefers-reduced-motion: reduce)";

function subscribe(callback: () => void) {
  const query = window.matchMedia(QUERY);
  query.addEventListener("change", callback);
  return () => query.removeEventListener("change", callback);
}

/** Whether the visitor prefers reduced motion (false on the server). */
export function useReducedMotionPreference() {
  return useSyncExternalStore(subscribe, () => window.matchMedia(QUERY).matches, () => false);
}

/** Paused state for a group of looping icons; toggling stops or restarts them. */
export function usePaused(stop: () => void, start: () => void) {
  const [paused, setPaused] = useState(false);
  function toggle() {
    if (paused) start();
    else stop();
    setPaused(!paused);
  }
  return [paused, toggle] as const;
}

/**
 * The one pause control for a panel of looping motion. Hidden under reduced
 * motion, where nothing loops.
 */
export function PauseButton({
  paused,
  onToggle,
  label,
  className = "",
}: {
  paused: boolean;
  onToggle: () => void;
  label: string;
  className?: string;
}) {
  const reduced = useReducedMotionPreference();
  if (reduced) return null;
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={paused ? `Play the ${label}` : `Pause the ${label}`}
      className={`l-disc ${className}`}
    >
      {paused ? <Play aria-hidden="true" className="size-4" /> : <Pause aria-hidden="true" className="size-4" />}
    </button>
  );
}
