"use client";
import { ChevronDown } from "lucide-react";
import Link from "next/link";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { AnimatedIcon, type AnimatedIconHandle, type IconNode, type Preset } from "@/lib/engine";
import { WALL, WALL_PRESETS, wallConfig } from "@/lib/landing";
import { editorHref } from "@/lib/url-state";
import { PauseButton } from "./pause-button";

type Choice = Preset | "mix";
const CHOICES: Choice[] = ["mix", ...(Object.keys(WALL_PRESETS) as Preset[])];
const choiceLabel = (choice: Choice) => (choice === "mix" ? "Mixed" : choice[0].toUpperCase() + choice.slice(1));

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
 * A wall of live icons, each looping its own preset through the Engine.
 * Choosing a preset plays it on every tile, swept corner to corner; each
 * tile opens its icon in the editor with the settings it shows. Under
 * reduced motion every icon rests (the Engine's default); the pause button
 * stops them all, and they stop by themselves while the wall is off screen.
 */
export function IconWall({ nodes, children }: { nodes: Record<string, IconNode>; children: ReactNode }) {
  const icons = WALL;
  const refs = useRef<(AnimatedIconHandle | null)[]>([]);
  const wall = useRef<HTMLUListElement>(null);
  const [choice, setChoice] = useState<Choice>("mix");
  const columns = useColumns();
  const [paused, setPaused] = useState(false);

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

  function choose(next: Choice) {
    setChoice(next);
    // A new preset plays on every tile, so the wall plays again.
    setPaused(false);
  }

  return (
    <>
      <div className="l-head">
        {children}
        <div className="wall-controls">
          <div role="group" aria-label="Preset" className="wall-chips">
            {CHOICES.map((item) => (
              <button
                key={item}
                type="button"
                className="chip"
                aria-pressed={item === choice}
                onClick={() => choose(item)}
              >
                {choiceLabel(item)}
              </button>
            ))}
          </div>
          <label className="wall-select relative">
            <span className="sr-only">Preset</span>
            <select className="field" value={choice} onChange={(event) => choose(event.target.value as Choice)}>
              {CHOICES.map((item) => (
                <option key={item} value={item}>
                  {choiceLabel(item)}
                </option>
              ))}
            </select>
            <ChevronDown
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-muted"
            />
          </label>
          <PauseButton
            paused={paused}
            onToggle={() => setPaused(!paused)}
            label="icon wall"
            className="ml-auto shrink-0"
          />
        </div>
      </div>
      <ul ref={wall} data-ui className="icon-wall fill">
        {icons.map((icon, i) => {
          const config = wallConfig(icon, i, columns, choice);
          const preset = config.layers[0].preset;
          return (
            <li key={icon.name} className="min-h-0">
              <Link
                href={editorHref(icon.name, config)}
                prefetch={false}
                className="card card-link wall-tile"
                aria-label={`${icon.name}, ${preset}. Open in the editor`}
                title={`${icon.name} · ${preset}`}
                onPointerEnter={() => {
                  if (!resting) refs.current[i]?.start();
                }}
                onFocus={() => {
                  if (!resting) refs.current[i]?.start();
                }}
              >
                <AnimatedIcon
                  key={`${choice}-${columns}-${resting}`}
                  ref={(handle) => {
                    refs.current[i] = handle;
                  }}
                  nodes={nodes[icon.name]}
                  defaults={resting ? { ...config, trigger: "manual" } : config}
                  size={32}
                  className="wall-icon"
                  aria-hidden="true"
                />
              </Link>
            </li>
          );
        })}
      </ul>
    </>
  );
}
