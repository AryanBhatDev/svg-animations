"use client";
import { useRef, useState } from "react";
import type { AnimatedIconConfig } from "@/lib/config";
import {
  AnimatedIcon,
  type AnimatedIconHandle,
  type IconNode,
  type Trigger,
  usePrefersReducedMotion,
} from "@/lib/engine";

/**
 * One live icon for a trigger, running the same Engine as the export: the
 * icon's own designed (Custom) motion, started by `trigger`. It respects
 * reduced motion like the exported component does by default.
 */
export function TriggerDemo({
  trigger,
  nodes,
  name,
  config,
}: {
  trigger: Trigger;
  nodes: IconNode;
  name: string;
  /** The icon's config (its Custom motion); the demo swaps in `trigger`. */
  config: AnimatedIconConfig;
}) {
  const icon = useRef<AnimatedIconHandle>(null);
  // Remounting replays mount and in-view, as a page load would.
  const [mount, setMount] = useState(0);
  const [started, setStarted] = useState(trigger === "loop");
  // Under reduced motion the icon rests (as the export does), so a loop is
  // never running and its button must not offer to stop it.
  const reduced = usePrefersReducedMotion();
  const playing = started && !reduced;

  const label =
    trigger === "loop"
      ? playing
        ? "Stop"
        : "Play"
      : trigger === "manual"
        ? "Play"
        : trigger === "mount" || trigger === "in-view"
          ? "Replay"
          : undefined;

  function act() {
    if (trigger === "mount" || trigger === "in-view") return setMount((n) => n + 1);
    if (trigger === "loop" && playing) icon.current?.stop();
    else icon.current?.start();
    if (trigger === "loop") setStarted(!playing);
  }

  return (
    <div className="docs-demo">
      <div className="docs-demo__tile" data-hover={trigger === "hover" ? "" : undefined}>
        <AnimatedIcon
          key={mount}
          ref={icon}
          nodes={nodes}
          defaults={{ ...config, trigger }}
          size={28}
          role="img"
          aria-label={`${name}, ${trigger} trigger`}
        />
      </div>
      {label ? (
        <button type="button" onClick={act} className="btn btn-secondary docs-demo__btn">
          {label}
          <span className="sr-only"> {trigger} demo</span>
        </button>
      ) : (
        <span className="docs-demo__hint" aria-hidden="true">
          {trigger === "hover" ? "Hover it" : "Click it"}
        </span>
      )}
    </div>
  );
}
