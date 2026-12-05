"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatedIcon, type IconHandle, usePrefersReducedMotion } from "@/lib/engine";
import { type IconPreview, previewConfig } from "@/lib/icon-search";
import { waveDelays } from "@/lib/landing";
import { editorHref } from "@/lib/url-state";
import { PauseButton } from "./pause-button";

/** Milliseconds between the wall playing one more icon, in its own motion. */
const BEAT = 1400;
/** The entrance wave: the last diagonal starts this long after the first. */
const WAVE = 720;
/** The beat takes over this long after the wave's last diagonal starts. */
const AFTER_WAVE = 1600;

/** What a wall tile needs of an icon, plus the line naming its motion (the server sends nothing more). */
export type WallIcon = Pick<IconPreview, "name" | "title" | "art" | "motion" | "defaults"> & { line: string };

/** How many columns the grid is laid out in right now (it changes at breakpoints). */
function columnsOf(grid: HTMLElement): number {
  return getComputedStyle(grid).gridTemplateColumns.split(" ").filter(Boolean).length || 1;
}

/**
 * A hairline grid of live icons through the Engine, each on its own authored
 * motion. The first time the grid comes into view the icons play once in a
 * diagonal wave from the top-left; after that one plays every beat, any plays
 * on hover or focus, and the caption names what the last one did. Every tile
 * opens its icon in the editor at its defaults. Under reduced motion nothing
 * plays by itself; the pause button stops the wall, and it rests off screen.
 */
export function IconWall({ icons }: { icons: readonly WallIcon[] }) {
  const refs = useRef<(IconHandle | null)[]>([]);
  const router = useRouter();
  const wall = useRef<HTMLUListElement>(null);
  const [paused, setPaused] = useState(false);
  const [current, setCurrent] = useState(0);
  const [waved, setWaved] = useState(false);
  const reduced = usePrefersReducedMotion();
  // The wall plays its tiles itself (manual), once each, never looping.
  const configs = useMemo(() => icons.map(previewConfig), [icons]);

  // Off screen the wall rests, so it costs nothing while you read elsewhere.
  // It counts as on screen once a third of it shows, so the wave is seen.
  const [offscreen, setOffscreen] = useState(true);
  useEffect(() => {
    const el = wall.current;
    if (!el || typeof IntersectionObserver === "undefined") return setOffscreen(false);
    const observer = new IntersectionObserver(([entry]) => setOffscreen(!entry.isIntersecting), {
      threshold: 0.33,
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  const resting = paused || offscreen;

  // The entrance, once: every icon plays its own motion in a diagonal wave.
  // Leaving or pausing mid-wave cancels what hasn't started, and the remount
  // below brings the rest to their static frame.
  useEffect(() => {
    const el = wall.current;
    if (waved || resting || reduced || !el || !icons.length) return;
    const delays = waveDelays(icons.length, columnsOf(el), WAVE);
    const timers = delays.map((delay, i) => setTimeout(() => refs.current[i]?.play(), delay));
    timers.push(setTimeout(() => setWaved(true), WAVE + AFTER_WAVE));
    return () => timers.forEach(clearTimeout);
  }, [waved, resting, reduced, icons.length]);

  // The beat: one more icon plays its motion, so the wall stays alive without
  // moving all at once.
  useEffect(() => {
    if (!waved || resting || reduced || !icons.length) return;
    let i = 0;
    const timer = setInterval(() => {
      // A stride that is prime to the tile count visits every tile once per round.
      i = (i + 7) % icons.length;
      setCurrent(i);
      refs.current[i]?.play();
    }, BEAT);
    return () => clearInterval(timer);
  }, [waved, resting, reduced, icons.length]);

  // A tile prefetches its editor page once the pointer or focus reaches it
  // (site rule 12), and plays.
  function play(i: number) {
    const icon = icons[i];
    if (icon) router.prefetch(editorHref(icon.name));
    setCurrent(i);
    if (!resting) refs.current[i]?.play();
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
                size={32}
                className="wall-icon"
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
        <PauseButton paused={paused} onToggle={() => setPaused(!paused)} label="icon wall" className="shrink-0" />
      </div>
    </div>
  );
}
