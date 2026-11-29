"use client";
import { ArrowRight } from "lucide-react";
import { Fragment, type ReactNode, useCallback, useEffect, useRef, useState } from "react";
import { AnimatedIcon, type AnimatedIconHandle, type AnimationLayer, type IconNode } from "@/lib/engine";
import { defaultConfig } from "@/lib/config";
import { STACK_LAYERS, STACK_STEPS } from "@/lib/landing";
import { PauseButton } from "./pause-button";

/** One pass of the full stack (draw, pop, wiggle) fits well inside this. */
const CYCLE_MS = 3600;

// Card n plays the first n layers, so the three cards show the stack building.
const STAGES = STACK_STEPS.map((step, i) => ({
  ...step,
  config: { ...defaultConfig, trigger: "manual" as const, layers: STACK_LAYERS.slice(0, i + 1) as AnimationLayer[] },
}));

/**
 * One icon building its layers: three cards started together on one clock,
 * each with one more layer than the last. Real Engine, real sequencing.
 * It runs only while on screen; paused or off screen the icons rest whole.
 * Under reduced motion they rest too (the Engine's default).
 */
export function StackShowcase({ nodes, name, children }: { nodes: IconNode; name: string; children: ReactNode }) {
  const refs = useRef<(AnimatedIconHandle | null)[]>([]);
  const timer = useRef<ReturnType<typeof setInterval>>(undefined);
  const grid = useRef<HTMLDivElement>(null);
  const [paused, setPaused] = useState(false);
  const [onscreen, setOnscreen] = useState(false);
  const running = onscreen && !paused;

  const play = useCallback(() => {
    const all = () => refs.current.forEach((icon) => icon?.start());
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

  // Stopping remounts the icons (their key), so they rest whole, never mid-move.
  useEffect(() => {
    if (!running) return;
    // Next frame: the remounted icons' own effects have settled (dev Strict
    // Mode re-runs them, and their cleanup stops whatever started earlier).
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
        <PauseButton paused={paused} onToggle={() => setPaused(!paused)} label="layer demo" className="shrink-0" />
      </div>
      <div ref={grid} data-ui className="fill stack-grid">
        {STAGES.map((stage, i) => (
          <Fragment key={stage.title}>
            {i > 0 && <ArrowRight aria-hidden="true" className="stack-then" />}
            <div
              className="stack-card card"
              onPointerEnter={() => {
                if (running) play();
              }}
            >
              <div className="stack-card__head">
                <h3 className="l-h3">
                  <span className="step-n">{i + 1}</span> {stage.title}
                </h3>
                <p>{stage.detail}</p>
              </div>
              <div className="stack-stage stage" data-bg="checker">
                <AnimatedIcon
                  key={String(running)}
                  ref={(handle) => {
                    refs.current[i] = handle;
                  }}
                  nodes={nodes}
                  defaults={stage.config}
                  size={112}
                  className="stack-icon"
                  role="img"
                  aria-label={`${name} icon, layers 1 to ${i + 1}`}
                />
              </div>
              <ul className="stack-layers" aria-label="Layers">
                {STACK_LAYERS.slice(0, i + 1).map((layer, j) => (
                  <li key={j} data-new={j === i ? "" : undefined}>
                    {layer.preset}
                  </li>
                ))}
              </ul>
            </div>
          </Fragment>
        ))}
      </div>
    </>
  );
}
