"use client";
import { Pause, Play } from "lucide-react";
import { useState } from "react";
import { usePrefersReducedMotion } from "@/lib/engine";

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
  // The Engine's own preference hook, so this hides exactly when icons rest.
  const reduced = usePrefersReducedMotion();
  if (reduced) return null;
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={paused ? `Play the ${label}` : `Pause the ${label}`}
      className={`btn btn-secondary btn-icon rounded-full ${className}`}
    >
      {paused ? <Play aria-hidden="true" className="size-4" /> : <Pause aria-hidden="true" className="size-4" />}
    </button>
  );
}
