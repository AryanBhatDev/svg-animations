"use client";
import { useState } from "react";
import { InterfaceIcon } from "@/components/site/interface-icon";
import { usePrefersReducedMotion } from "@/lib/engine";

/**
 * The one pause control for a panel of looping motion. Hidden under reduced
 * motion, where nothing loops, unless the panel starts paused there and lets
 * the visitor start it (`showWhenReduced`).
 */
export function PauseButton({
  paused,
  onToggle,
  label,
  className = "",
  showWhenReduced = false,
}: {
  paused: boolean;
  onToggle: () => void;
  label: string;
  className?: string;
  showWhenReduced?: boolean;
}) {
  // The Engine's own preference hook, so this hides exactly when icons rest.
  const reduced = usePrefersReducedMotion();
  // Only a press swaps the icon in with motion: the server-rendered one
  // arrives with the page.
  const [pressed, setPressed] = useState(false);
  if (reduced && !showWhenReduced) return null;
  return (
    <button
      type="button"
      onClick={() => {
        setPressed(true);
        onToggle();
      }}
      aria-label={paused ? `Play the ${label}` : `Pause the ${label}`}
      className={`btn btn-secondary btn-icon rounded-full ${className}`}
    >
      {/* Keyed, so each swap is a new element that enters (.icon-swap). */}
      <span key={paused ? "play" : "pause"} className={`grid ${pressed ? "icon-swap" : ""}`}>
        <InterfaceIcon name={paused ? "play" : "pause"} className="size-4" />
      </span>
    </button>
  );
}
