"use client";
import { type ReactNode, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { clampToRange } from "@/lib/config";
import { AnimatedIcon, type IconHandle } from "@/lib/engine";
import { type LandingIcon, SHOWCASE_STEPS } from "@/lib/landing";
import { PauseButton } from "./pause-button";

/** One play of the motion, plus a rest, fits well inside this. */
const CYCLE_MS = 2400;

/**
 * One icon's authored motion at three intensities, started together on one
 * clock: the same motion, tuned softer or stronger, always ending on the
 * static frame. It runs only while on screen; paused or off screen the icons
 * rest. Under reduced motion they rest too (the Engine's default).
 */
export function TuningShowcase({ icon, children }: { icon: LandingIcon; children: ReactNode }) {
  const refs = useRef<(IconHandle | null)[]>([]);
  const timer = useRef<ReturnType<typeof setInterval>>(undefined);
  const grid = useRef<HTMLDivElement>(null);
  const [paused, setPaused] = useState(false);
  const [onscreen, setOnscreen] = useState(false);
  const running = onscreen && !paused;
  const stages = useMemo(
    () =>
      SHOWCASE_STEPS.map((step) => ({
        ...step,
        config: {
          ...icon.defaults,
          trigger: "manual" as const,
          loop: false,
          intensity: clampToRange(step.intensity, icon.ranges.intensity),
        },
      })),
    [icon],
  );

  const play = useCallback(() => {
    const all = () => refs.current.forEach((handle) => handle?.play());
    clearInterval(timer.current);
    all();
    timer.current = setInterval(all, CYCLE_MS);
  }, []);

  useEffect(() => {
    const el = grid.current;
    if (!el || typeof IntersectionObserver === "undefined") return setOnscreen(true);
    const observer = new IntersectionObserver(([entry]) => setOnscreen(entry.isIntersecting));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Stopping remounts the icons (their key), so they rest, never mid-move.
  useEffect(() => {
    if (!running) return;
    const frame = requestAnimationFrame(play);
    return () => {
      cancelAnimationFrame(frame);
      clearInterval(timer.current);
    };
  }, [running, play]);

  return (
    <>
      <div className="l-head l-head--row">
        {children}
        <PauseButton paused={paused} onToggle={() => setPaused(!paused)} label="motion demo" className="shrink-0" />
      </div>
      <div ref={grid} data-ui className="showcase">
        {stages.map((stage, i) => (
          <figure
            key={stage.title}
            className="showcase-cell"
            data-step={stage.intensity === 1 ? "drawn" : undefined}
            onPointerEnter={() => {
              if (running) play();
            }}
          >
            <div className="showcase-stage">
              <AnimatedIcon
                key={String(running)}
                ref={(handle) => {
                  refs.current[i] = handle;
                }}
                art={icon.art}
                motion={icon.motion}
                config={stage.config}
                size={96}
                className="showcase-icon"
                role="img"
                aria-label={`${icon.name} icon, ${stage.detail.toLowerCase()}`}
              />
            </div>
            <figcaption className="showcase-label">
              <span className="showcase-label__title">{stage.title}</span>
              <span className="showcase-label__value">{stage.detail}</span>
            </figcaption>
          </figure>
        ))}
      </div>
    </>
  );
}
