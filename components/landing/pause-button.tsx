"use client";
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
  if (reduced && !showWhenReduced) return null;
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={paused ? `Play the ${label}` : `Pause the ${label}`}
      className={`btn btn-secondary btn-icon rounded-full ${className}`}
    >
      {paused ? <InterfaceIcon name="play" className="size-4" /> : <InterfaceIcon name="pause" className="size-4" />}
    </button>
  );
}
