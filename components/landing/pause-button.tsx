"use client";
import { InterfaceIcon } from "@/components/site/interface-icon";
import { usePrefersReducedMotion } from "@/lib/engine";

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
      {paused ? <InterfaceIcon name="play" className="size-4" /> : <InterfaceIcon name="pause" className="size-4" />}
    </button>
  );
}
