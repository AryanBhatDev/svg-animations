"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatedIcon, type IconHandle, usePrefersReducedMotion } from "@/lib/engine";
import { type IconPreview, previewConfig } from "@/lib/icon-search";
import { waveDelays } from "@/lib/landing";
import { editorHref } from "@/lib/url-state";
import { PauseButton } from "./pause-button";

/** The start: the last diagonal of the wall starts looping this long after the first. */
const WAVE = 720;

/** What a wall tile needs of an icon, plus the line naming its motion (the server sends nothing more). */
export type WallIcon = Pick<IconPreview, "name" | "title" | "art" | "motion" | "defaults"> & { line: string };

/** How many columns the grid is laid out in right now (it changes at breakpoints). */
function columnsOf(grid: HTMLElement): number {
  return getComputedStyle(grid).gridTemplateColumns.split(" ").filter(Boolean).length || 1;
}

/**
 * A hairline grid of live icons through the Engine, every one looping its own
 * authored motion from page load (the editor's Infinite loop, so each cycle
 * ends on the pose it starts from). They start in a diagonal wave from the
 * top-left, so the wall never ticks in step. Only the pause button stops
 * them; off screen or in a hidden tab each icon waits on its static frame
 * and picks up again once it can be seen (the Engine's infinite loop does
 * this), which still counts as running. Hovering or focusing a tile names
 * its motion in the caption and prefetches its editor page. Under reduced
 * motion the wall starts paused, and the button starts it.
 */
export function IconWall({ icons }: { icons: readonly WallIcon[] }) {
  const refs = useRef<(IconHandle | null)[]>([]);
  const router = useRouter();
  const wall = useRef<HTMLUListElement>(null);
  const reduced = usePrefersReducedMotion();
  // What the visitor chose with the button (null until they press it). Until
  // then the wall runs, unless they prefer reduced motion.
  const [choice, setChoice] = useState<boolean | null>(null);
  const paused = choice ?? reduced;
  const [current, setCurrent] = useState(0);
  // Every tile on its own motion, played by the wall (manual), looping forever.
  const configs = useMemo(
    () => icons.map((icon) => ({ ...previewConfig(icon), loop: "infinite" as const })),
    [icons],
  );

  // Running, every icon starts its loop in the wave; paused, each finishes the
  // cycle under way and rests on its static frame.
  useEffect(() => {
    const el = wall.current;
    if (!el || !icons.length) return;
    if (paused) {
      refs.current.forEach((icon) => icon?.stop());
      return;
    }
    const delays = waveDelays(icons.length, columnsOf(el), WAVE);
    const timers = delays.map((delay, i) => setTimeout(() => refs.current[i]?.play(), delay));
    return () => timers.forEach(clearTimeout);
  }, [paused, icons.length]);

  // A tile prefetches its editor page once the pointer or focus reaches it
  // (site rule 12), and the caption names its motion.
  function point(i: number) {
    const icon = icons[i];
    if (icon) router.prefetch(editorHref(icon.name));
    setCurrent(i);
  }

  const shown = icons[current] ?? icons[0];

  return (
    <div className="wall">
      <ul ref={wall} data-ui className="icon-wall">
        {icons.map((icon, i) => (
          <li key={icon.name}>
            <Link
              href={editorHref(icon.name)}
              prefetch={false}
              className="wall-tile"
              data-current={i === current ? "" : undefined}
              aria-label={`${icon.name}: ${icon.line} Open in the editor`}
              onPointerEnter={() => point(i)}
              onFocus={() => point(i)}
            >
              <AnimatedIcon
                ref={(handle) => {
                  refs.current[i] = handle;
                }}
                art={icon.art}
                motion={icon.motion}
                config={configs[i]}
                size={32}
                className="wall-icon"
                // Pressing play under reduced motion is the visitor asking for it.
                ignoreReducedMotion={!paused}
                aria-hidden="true"
              />
              <span className="wall-name" aria-hidden="true">
                {icon.name}
              </span>
            </Link>
          </li>
        ))}
      </ul>
      <div className="wall-foot">
        {shown && (
          <p className="wall-caption" aria-hidden="true">
            <span className="wall-caption__name">{shown.name}</span>
            <span>{shown.line}</span>
          </p>
        )}
        <PauseButton
          paused={paused}
          onToggle={() => setChoice(!paused)}
          label="icon wall"
          className="shrink-0"
          showWhenReduced
        />
      </div>
    </div>
  );
}
