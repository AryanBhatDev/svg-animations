"use client";
import Link from "next/link";
import { type ReactNode, useRef } from "react";
import { AnimatedIcon, type AnimatedIconConfig, type AnimatedIconHandle, type IconNode } from "@/lib/engine";
import { editorHref } from "@/lib/url-state";
import { PauseButton, usePaused } from "./pause-button";

export type WallIcon = { name: string; nodes: IconNode; config: AnimatedIconConfig };

/**
 * A wall of live icons, each looping its own preset through the Engine.
 * Each tile opens its icon in the editor with the same settings. Under
 * reduced motion every icon rests (the Engine's default), and the pause
 * button stops them all.
 */
export function IconWall({ icons, children }: { icons: WallIcon[]; children: ReactNode }) {
  const refs = useRef<(AnimatedIconHandle | null)[]>([]);
  const [paused, toggle] = usePaused(
    () => refs.current.forEach((icon) => icon?.stop()),
    () => refs.current.forEach((icon) => icon?.start()),
  );

  return (
    <>
      <div className="l-head flex items-end justify-between gap-6">
        <div>{children}</div>
        <PauseButton paused={paused} onToggle={toggle} label="icon wall" className="shrink-0" />
      </div>
      <ul data-ui className="icon-wall fill grid grid-cols-4 gap-2 sm:grid-cols-6 sm:gap-3 lg:grid-cols-8">
        {icons.map((icon, i) => (
          <li key={icon.name} className="min-h-0">
            <Link
              href={editorHref(icon.name, icon.config)}
              prefetch={false}
              className="l-card flex h-full items-center justify-center rounded-xl border border-line bg-surface text-ink"
              aria-label={`${icon.name}, ${icon.config.layers[0].preset}. Open in the editor`}
              title={`${icon.name} · ${icon.config.layers[0].preset}`}
              onPointerEnter={() => {
                if (!paused) refs.current[i]?.start();
              }}
            >
              <AnimatedIcon
                ref={(handle) => {
                  refs.current[i] = handle;
                }}
                nodes={icon.nodes}
                defaults={icon.config}
                size={32}
                aria-hidden="true"
              />
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
