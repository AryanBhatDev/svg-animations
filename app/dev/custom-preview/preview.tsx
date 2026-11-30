"use client";
import { useMemo, useState } from "react";
import { type AnimatedIconConfig, RANGES, type Trigger } from "@/lib/config";
import { customConfig } from "@/lib/custom";
import { AnimatedIcon, type IconNode } from "@/lib/engine";

export type PreviewIcon = {
  name: string;
  nodes: IconNode;
  motion: string;
  why: string;
  parts: string[];
  maxIntensity: number;
};

const TRIGGERS: { trigger: Trigger; label: string }[] = [
  { trigger: "hover", label: "Hover" },
  { trigger: "loop", label: "Loop" },
  { trigger: "click", label: "Click" },
];

function Live({ name, nodes, trigger, speed, intensity }: PreviewIcon & { trigger: Trigger; speed: number; intensity: number }) {
  const config = useMemo<AnimatedIconConfig>(() => {
    const base = customConfig(name);
    return { ...base, trigger, custom: { ...base.custom!, speed, intensity } };
  }, [name, trigger, speed, intensity]);
  return (
    <AnimatedIcon
      nodes={nodes}
      defaults={config}
      size={48}
      data-preview={`${name}-${trigger}`}
      aria-label={`${name}, ${trigger}`}
      role="img"
    />
  );
}

function Slider({
  label,
  value,
  onChange,
  range,
}: {
  label: string;
  value: number;
  onChange: (value: number) => void;
  range: { min: number; max: number; step: number };
}) {
  return (
    <label className="flex items-center gap-3 text-sm text-ink-2">
      <span className="w-16">{label}</span>
      <input
        type="range"
        min={range.min}
        max={range.max}
        step={range.step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-40 accent-(--accent)"
      />
      <span className="w-10 font-mono text-muted tabular-nums">{value.toFixed(2)}</span>
    </label>
  );
}

export function CustomPreview({ icons }: { icons: PreviewIcon[] }) {
  const [speed, setSpeed] = useState(1);
  const [intensity, setIntensity] = useState(1);
  return (
    <div className="page-wrap pt-12 pb-20 sm:pt-16">
      <header className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-2xl">
          <p className="text-label font-medium text-muted">Development only</p>
          <h1 className="mt-2 text-h1 text-balance">Custom animations: first batch</h1>
          <p className="mt-4 text-lead text-pretty text-ink-2">
            {icons.length} hand-made choreographies. Hover the first icon of each card, watch the loop, click the
            third. Intensity is capped per icon where a part would leave the box.
          </p>
        </div>
        <div className="flex flex-col gap-2">
          <Slider label="Speed" value={speed} onChange={setSpeed} range={RANGES.speed} />
          <Slider label="Intensity" value={intensity} onChange={setIntensity} range={RANGES.intensity} />
        </div>
      </header>

      <ul className="mt-10 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {icons.map((icon) => (
          <li key={icon.name} className="card flex flex-col overflow-hidden" data-icon={icon.name}>
            <div className="grid grid-cols-3 gap-px border-b border-line bg-line">
              {TRIGGERS.map(({ trigger, label }) => (
                <div key={trigger} className="flex flex-col items-center gap-2 bg-surface pt-5 pb-3 text-ink">
                  <Live {...icon} trigger={trigger} speed={speed} intensity={intensity} />
                  <span className="text-label text-muted">{label}</span>
                </div>
              ))}
            </div>
            <div className="flex flex-1 flex-col gap-2 p-4">
              <h2 className="font-mono text-sm font-medium text-ink">{icon.name}</h2>
              <p className="text-sm text-pretty text-ink-2">{icon.motion}</p>
              <p className="text-sm text-pretty text-muted">{icon.why}</p>
              <p className="mt-auto pt-2 text-label text-muted">
                Parts: {icon.parts.join(", ")} · max intensity {icon.maxIntensity}
              </p>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
