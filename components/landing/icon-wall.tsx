"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { type ReactNode, useEffect, useMemo, useRef, useState } from "react";
import { AnimatedIcon, type IconHandle, usePrefersReducedMotion } from "@/lib/engine";
import { type IconPreview, previewConfig } from "@/lib/icon-search";
import { MOTION_LINES } from "@/lib/icons/motion-lines.generated";
import { editorHref } from "@/lib/url-state";
import { PauseButton } from "./pause-button";

/** Milliseconds between the wall playing one more icon, in its own motion. */
const BEAT = 1100;

/** What a wall tile needs of an icon (the server page sends nothing more). */
export type WallIcon = Pick<IconPreview, "name" | "title" | "art" | "motion" | "defaults">;

/**
 * A hairline grid of live icons through the Engine, each on its own authored
 * motion: one plays every beat, any plays on hover or focus, and the caption
 * names what it does. Every tile opens its icon in the editor at its defaults.
 * Under reduced motion nothing plays by itself; the pause button stops the
 * wall, and it stops by itself off screen.
 */
export function IconWall({ icons, children }: { icons: readonly WallIcon[]; children: ReactNode }) {
  const refs = useRef<(IconHandle | null)[]>([]);
  const router = useRouter();
  const wall = useRef<HTMLUListElement>(null);
  const [paused, setPaused] = useState(false);
  const [current, setCurrent] = useState(0);
  const reduced = usePrefersReducedMotion();
  // The wall plays its tiles itself (manual), once each, never looping.
  const configs = useMemo(
    () => icons.map(previewConfig),
    [icons],
  );

  // Off screen the wall rests, so it costs nothing while you read elsewhere.
  const [offscreen, setOffscreen] = useState(false);
  useEffect(() => {
    const el = wall.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(([entry]) => setOffscreen(!entry.isIntersecting));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  const resting = paused || offscreen;

  // The beat: one more icon plays its motion, so the wall is alive without
  // moving all at once.
  useEffect(() => {
    if (resting || reduced || !icons.length) return;
    let i = 0;
    const timer = setInterval(() => {
      // A stride that is prime to the tile count visits every tile once per round.
      i = (i + 11) % icons.length;
      setCurrent(i);
      refs.current[i]?.play();
    }, BEAT);
    return () => clearInterval(timer);
  }, [resting, reduced, icons.length]);

  // A long list doesn't prefetch every tile; a tile prefetches its editor page
  // once the pointer or focus reaches it (site rule 12).
  function play(i: number) {
    const icon = icons[i];
    if (icon) router.prefetch(editorHref(icon.name));
    setCurrent(i);
    if (!resting) refs.current[i]?.play();
  }

  const shown = icons[current] ?? icons[0];

  return (
    <>
      <div className="l-head l-head--split">
        <div>{children}</div>
        <div className="wall-controls">
          <PauseButton paused={paused} onToggle={() => setPaused(!paused)} label="icon wall" className="shrink-0" />
        </div>
      </div>
      <ul ref={wall} data-ui className="icon-wall">
        {icons.map((icon, i) => (
          <li key={icon.name} className="min-h-0">
            <Link
              href={editorHref(icon.name)}
              prefetch={false}
              className="wall-tile"
              data-current={i === current ? "" : undefined}
              aria-label={`${icon.name}: ${MOTION_LINES[icon.name] ?? `${icon.title}.`} Open in the editor`}
              onPointerEnter={() => play(i)}
              onFocus={() => play(i)}
            >
              <AnimatedIcon
                key={String(resting)}
                ref={(handle) => {
                  refs.current[i] = handle;
                }}
                art={icon.art}
                motion={icon.motion}
                config={configs[i]}
                size={28}
                className="wall-icon"
                aria-hidden="true"
              />
              <span className="wall-name">{icon.name}</span>
            </Link>
          </li>
        ))}
      </ul>
      {shown && (
        <p className="wall-caption" aria-hidden="true">
          <span className="font-mono">{shown.name}</span>
          {MOTION_LINES[shown.name] ?? shown.title}
        </p>
      )}
    </>
  );
}
