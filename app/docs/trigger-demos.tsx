"use client";
import { useMemo, useRef, useState } from "react";
import {
  AnimatedIcon,
  type ArtNode,
  type IconConfig,
  type IconHandle,
  type IconMotion,
  type Trigger,
} from "@/lib/engine";

/**
 * One live icon for a trigger, running the same Engine as the export: the
 * icon's own motion at its defaults, started by `trigger`. It respects
 * reduced motion like the exported component does by default.
 */
export function TriggerDemo({
  trigger,
  art,
  motion,
  name,
  config,
}: {
  trigger: Trigger;
  art: ArtNode[];
  motion: IconMotion;
  name: string;
  /** The icon's defaults; the demo swaps in `trigger`. */
  config: IconConfig;
}) {
  const icon = useRef<IconHandle>(null);
  // Remounting replays mount and in-view, as a page load would.
  const [mount, setMount] = useState(0);
  const demoConfig = useMemo(() => ({ ...config, trigger }), [config, trigger]);

  const label =
    trigger === "manual" ? "Play" : trigger === "mount" || trigger === "in-view" ? "Replay" : undefined;

  function act() {
    if (trigger === "mount" || trigger === "in-view") return setMount((n) => n + 1);
    icon.current?.play();
  }

  return (
    <div className="docs-demo">
      <div className="docs-demo__tile" data-hover={trigger === "hover" ? "" : undefined}>
        <AnimatedIcon
          key={mount}
          ref={icon}
          art={art}
          motion={motion}
          config={demoConfig}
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
