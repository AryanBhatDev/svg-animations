"use client";
import { useCallback, useEffect, useRef } from "react";
import { AnimatedIcon, type AnimatedIconHandle, type AnimationLayer, type IconNode } from "@/lib/engine";
import { defaultConfig } from "@/lib/config";
import { STACK_LAYERS, STACK_STEPS } from "@/lib/landing";
import { PauseButton, usePaused } from "./pause-button";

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
 */
export function StackShowcase({ nodes, name }: { nodes: IconNode; name: string }) {
  const refs = useRef<(AnimatedIconHandle | null)[]>([]);
  const timer = useRef<ReturnType<typeof setInterval>>(undefined);

  const play = useCallback(() => {
    const all = () => refs.current.forEach((icon) => icon?.start());
    clearInterval(timer.current);
    all();
    timer.current = setInterval(all, CYCLE_MS);
  }, []);
  const halt = useCallback(() => {
    clearInterval(timer.current);
    refs.current.forEach((icon) => icon?.stop());
  }, []);

  useEffect(() => {
    play();
    return halt;
  }, [play, halt]);

  const [paused, toggle] = usePaused(halt, play);

  return (
    <div data-ui className="fill relative grid min-h-0 grid-cols-3 gap-2 sm:gap-6">
      {STAGES.map((stage, i) => (
        <div
          key={stage.title}
          className="stack-card flex min-h-0 min-w-0 flex-col rounded-2xl border border-line bg-surface p-6"
          onPointerEnter={() => {
            if (!paused) play();
          }}
        >
          <h3 className="text-xl font-medium tracking-tight">
            <span className="text-muted tabular-nums">{i + 1}</span> {stage.title}
          </h3>
          <p className="mt-1 text-base text-muted">{stage.detail}</p>
          <div className="flex min-h-0 flex-1 items-center justify-center py-6">
            <AnimatedIcon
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
        </div>
      ))}
      <PauseButton paused={paused} onToggle={toggle} label="layer demo" className="absolute right-3 bottom-3" />
    </div>
  );
}
