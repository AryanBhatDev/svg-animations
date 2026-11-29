"use client";
import { useRef, useState } from "react";
import { defaultConfig } from "@/lib/config";
import { AnimatedIcon, type AnimatedIconHandle, type IconNode, type Trigger } from "@/lib/engine";

/**
 * One live icon for a trigger, running the same Engine as the export. It
 * respects reduced motion like the exported component does by default.
 */
export function TriggerDemo({ trigger, nodes, name }: { trigger: Trigger; nodes: IconNode; name: string }) {
  const icon = useRef<AnimatedIconHandle>(null);
  // Remounting replays mount and in-view, as a page load would.
  const [mount, setMount] = useState(0);
  const [playing, setPlaying] = useState(trigger === "loop");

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
    if (trigger === "loop") setPlaying(!playing);
  }

  return (
    <div className="flex items-center gap-3 sm:w-36">
      <div className="flex size-14 shrink-0 items-center justify-center rounded-lg border border-line bg-surface">
        <AnimatedIcon
          key={mount}
          ref={icon}
          nodes={nodes}
          defaults={{ ...defaultConfig, trigger }}
          size={28}
          role="img"
          aria-label={`${name}, ${trigger} trigger`}
        />
      </div>
      {label && (
        <button
          type="button"
          onClick={act}
          className="h-11 rounded-md border border-line-strong bg-surface px-3 text-sm transition-[background-color,transform] hover:bg-surface-2 active:scale-[0.97]"
        >
          {label}
          <span className="sr-only"> {trigger} demo</span>
        </button>
      )}
    </div>
  );
}
