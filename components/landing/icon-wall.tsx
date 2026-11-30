"use client";
import Link from "next/link";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { AnimatedIcon, type AnimatedIconHandle, type IconNode, type Preset, usePrefersReducedMotion } from "@/lib/engine";
import { WALL, WALL_PRESETS, wallConfig } from "@/lib/landing";
import { editorHref } from "@/lib/url-state";
import { PauseButton } from "./pause-button";

type Choice = Preset | "own";
// Draw is left out: a preset applied part by part is not what the wall is about.
const PRESETS = (Object.keys(WALL_PRESETS) as Preset[]).filter((preset) => preset !== "draw");
const cap = (word: string) => word[0].toUpperCase() + word.slice(1);

/** Milliseconds between the wall playing one more icon, in its own motion. */
const BEAT = 1100;

/** The wall's columns at each width (landing.css .icon-wall): 4, 6 from 640, 8 from 1024. */
function useColumns() {
  const [columns, setColumns] = useState(8);
  useEffect(() => {
    const wide = matchMedia("(min-width: 1024px)");
    const mid = matchMedia("(min-width: 640px)");
    const update = () => setColumns(wide.matches ? 8 : mid.matches ? 6 : 4);
    update();
    wide.addEventListener("change", update);
    mid.addEventListener("change", update);
    return () => {
      wide.removeEventListener("change", update);
      mid.removeEventListener("change", update);
    };
  }, []);
  return columns;
}

/**
 * A hairline grid of live icons through the Engine. By default each tile is
 * its icon's designed (Custom) motion: one plays every beat, any plays on
 * hover or focus, and the caption names what it does. Choosing a preset loops
 * that preset on every tile, swept corner to corner. Every tile opens its icon
 * in the editor with what it shows. Under reduced motion nothing plays by
 * itself; the pause button stops the wall, and it stops by itself off screen.
 */
export function IconWall({
  nodes,
  motions,
  children,
}: {
  nodes: Record<string, IconNode>;
  /** Each icon's one-line motion, from the Custom catalog. */
  motions: Record<string, string>;
  children: ReactNode;
}) {
  const refs = useRef<(AnimatedIconHandle | null)[]>([]);
  const wall = useRef<HTMLUListElement>(null);
  const [choice, setChoice] = useState<Choice>("own");
  const columns = useColumns();
  const [paused, setPaused] = useState(false);
  const [current, setCurrent] = useState(0);
  const reduced = usePrefersReducedMotion();

  // Off screen the wall rests, so it costs nothing while you read elsewhere.
  const [offscreen, setOffscreen] = useState(false);
  useEffect(() => {
    const el = wall.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(([entry]) => setOffscreen(!entry.isIntersecting));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  // Resting tiles remount without a trigger, so each shows its whole icon.
  const resting = paused || offscreen;

  // The beat: in "own", one more icon plays its motion, so the wall is alive
  // without moving all at once.
  useEffect(() => {
    if (choice !== "own" || resting || reduced) return;
    let i = 0;
    const timer = setInterval(() => {
      // A stride that is prime to the tile count visits every tile once per round.
      i = (i + 11) % WALL.length;
      setCurrent(i);
      refs.current[i]?.start();
    }, BEAT);
    return () => clearInterval(timer);
  }, [choice, resting, reduced]);

  function choose(next: Choice) {
    setChoice(next);
    // A new choice plays on every tile, so the wall plays again.
    setPaused(false);
  }

  function play(i: number) {
    setCurrent(i);
    if (!resting) refs.current[i]?.start();
  }

  const shown = WALL[current];

  return (
    <>
      <div className="l-head l-head--split">
        <div>{children}</div>
        <div className="wall-controls">
          <div role="group" aria-label="Motion" className="wall-chips">
            <button type="button" className="chip" aria-pressed={choice === "own"} onClick={() => choose("own")}>
              Its own
            </button>
            <span aria-hidden="true" className="wall-or">
              or a preset
            </span>
            {PRESETS.map((item) => (
              <button
                key={item}
                type="button"
                className="chip"
                aria-pressed={item === choice}
                onClick={() => choose(item)}
              >
                {cap(item)}
              </button>
            ))}
          </div>
          <PauseButton paused={paused} onToggle={() => setPaused(!paused)} label="icon wall" className="shrink-0" />
        </div>
      </div>
      <ul ref={wall} data-ui className="icon-wall">
        {WALL.map((icon, i) => {
          const config = wallConfig(icon, i, columns, choice, nodes[icon.name]);
          const what = choice === "own" ? motions[icon.name] : cap(choice);
          return (
            <li key={icon.name} className="min-h-0">
              <Link
                href={editorHref(icon.name, config)}
                prefetch={false}
                className="wall-tile"
                data-current={choice === "own" && i === current ? "" : undefined}
                aria-label={`${icon.name}: ${what} Open in the editor`}
                onPointerEnter={() => play(i)}
                onFocus={() => play(i)}
              >
                <AnimatedIcon
                  key={`${choice}-${columns}-${resting}`}
                  ref={(handle) => {
                    refs.current[i] = handle;
                  }}
                  nodes={nodes[icon.name]}
                  defaults={resting ? { ...config, trigger: "manual" } : config}
                  size={28}
                  className="wall-icon"
                  aria-hidden="true"
                />
                <span className="wall-name">{icon.name}</span>
              </Link>
            </li>
          );
        })}
      </ul>
      <p className="wall-caption" aria-hidden="true">
        {choice === "own" ? (
          <>
            <span className="font-mono">{shown.name}</span>
            {motions[shown.name]}
          </>
        ) : (
          <>
            <span className="font-mono">{cap(choice)}</span>
            One preset on every icon, the same in Normal mode in the editor.
          </>
        )}
      </p>
    </>
  );
}
