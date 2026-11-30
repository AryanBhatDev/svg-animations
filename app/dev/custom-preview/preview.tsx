"use client";
import { useMemo, useState } from "react";
import { type AnimatedIconConfig, type Choreography, RANGES, type Trigger } from "@/lib/config";
import { customConfig } from "@/lib/custom";
import { AnimatedIcon, type IconNode } from "@/lib/engine";

export type PreviewIcon = {
  /** Names the card and its previews; the icon's name unless it is a demo. */
  id?: string;
  name: string;
  /** Plays this instead of the icon's own Custom animation (an Engine demo). */
  choreography?: Choreography;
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

function Live({
  id,
  name,
  nodes,
  choreography,
  trigger,
  speed,
  intensity,
}: PreviewIcon & { trigger: Trigger; speed: number; intensity: number }) {
  const config = useMemo<AnimatedIconConfig>(() => {
    const base = customConfig(name, nodes);
    return {
      ...base,
      trigger,
      custom: { ...base.custom!, speed, intensity, choreography: choreography ?? base.custom!.choreography },
    };
  }, [name, nodes, choreography, trigger, speed, intensity]);
  return (
    <AnimatedIcon
      nodes={nodes}
      defaults={config}
      size={48}
      data-preview={`${id ?? name}-${trigger}`}
      aria-label={`${id ?? name}, ${trigger}`}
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

function Cards({ icons, speed, intensity }: { icons: PreviewIcon[]; speed: number; intensity: number }) {
  return (
    <ul className="mt-10 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {icons.map((icon) => (
        <li key={icon.id ?? icon.name} className="card flex flex-col overflow-hidden" data-icon={icon.id ?? icon.name}>
          <div className="grid grid-cols-3 gap-px border-b border-line bg-line">
            {TRIGGERS.map(({ trigger, label }) => (
              <div key={trigger} className="flex flex-col items-center gap-2 bg-surface pt-5 pb-3 text-ink">
                <Live {...icon} trigger={trigger} speed={speed} intensity={intensity} />
                <span className="text-label text-muted">{label}</span>
              </div>
            ))}
          </div>
          <div className="flex flex-1 flex-col gap-2 p-4">
            <h2 className="font-mono text-sm font-medium text-ink">{icon.id ?? icon.name}</h2>
            <p className="text-sm text-pretty text-ink-2">{icon.motion}</p>
            <p className="text-sm text-pretty text-muted">{icon.why}</p>
            <p className="mt-auto pt-2 text-label text-muted">
              Parts: {icon.parts.join(", ")} · max intensity {icon.maxIntensity}
            </p>
          </div>
        </li>
      ))}
    </ul>
  );
}

/** A titled group of cards: a family rule's icons, or the fallbacks. */
export type PreviewSection = { id: string; title: string; blurb: string; icons: PreviewIcon[] };

export function CustomPreview({ icons, sections = [] }: { icons: PreviewIcon[]; sections?: PreviewSection[] }) {
  const [speed, setSpeed] = useState(1);
  const [intensity, setIntensity] = useState(1);
  return (
    <div className="page-wrap pt-12 pb-20 sm:pt-16">
      <header className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-2xl">
          <p className="text-label font-medium text-muted">Development only</p>
          <h1 className="mt-2 text-h1 text-balance">Custom animations</h1>
          <p className="mt-4 text-lead text-pretty text-ink-2">
            {icons.length} hand-made choreographies, then every family rule on the icons that show it best, then
            the whole-icon fallbacks. Hover the first icon of each card, watch the loop, click the third.
            Intensity is capped per icon where a part would leave the box or reach its stage.
          </p>
          {sections.length > 0 && (
            <nav aria-label="Families" className="mt-4 flex flex-wrap gap-x-3 gap-y-1 text-sm">
              {sections.map((section) => (
                <a key={section.id} href={`#${section.id}`} className="font-mono text-muted hover:text-ink">
                  {section.id}
                </a>
              ))}
            </nav>
          )}
        </div>
        <div className="flex flex-col gap-2">
          <Slider label="Speed" value={speed} onChange={setSpeed} range={RANGES.speed} />
          <Slider label="Intensity" value={intensity} onChange={setIntensity} range={RANGES.intensity} />
        </div>
      </header>

      <Cards icons={icons} speed={speed} intensity={intensity} />

      {sections.map((section) => (
        <section key={section.id} id={section.id} className="mt-16 scroll-mt-24" data-section={section.id}>
          <h2 className="text-h2">{section.title}</h2>
          <p className="mt-2 max-w-2xl text-pretty text-ink-2">{section.blurb}</p>
          <Cards icons={section.icons} speed={speed} intensity={intensity} />
        </section>
      ))}
    </div>
  );
}
